param(
    [int]$BackendPort = 8000,
    [int]$FrontendPort = 5174,
    [int]$EventDelayMs = 700,
    [switch]$NoBrowser,
    [switch]$UseRealLLM,
    [switch]$KillExisting
)

$ErrorActionPreference = "Stop"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$FrontendRoot = Join-Path $Root "frontend"
$LogDir = Join-Path $Root "logs"
$BackendLog = Join-Path $LogDir "thesis-demo-backend.log"
$FrontendLog = Join-Path $LogDir "thesis-demo-frontend.log"
$FrontendUrl = "http://127.0.0.1:$FrontendPort/"
$BackendHealthUrl = "http://127.0.0.1:$BackendPort/health"

if ($BackendPort -ne 8000) {
    throw "The current frontend connects to ws://localhost:8000/ws/agent, so BackendPort must stay 8000 for this demo."
}

function Write-Info($message) {
    Write-Host "[thesis-demo] $message" -ForegroundColor Cyan
}

function Write-Warn($message) {
    Write-Host "[thesis-demo] $message" -ForegroundColor Yellow
}

function Get-PortOwners([int]$Port) {
    try {
        @(Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue |
            Where-Object { $_.OwningProcess -and $_.State -in @("Listen", "Established") } |
            Select-Object -ExpandProperty OwningProcess -Unique)
    } catch {
        @()
    }
}

function Stop-ProcessTree([int]$ProcessId) {
    try {
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$ProcessId" -ErrorAction SilentlyContinue |
            ForEach-Object { Stop-ProcessTree -ProcessId $_.ProcessId }
        Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
    } catch {
        # Best-effort cleanup for local demo processes.
    }
}

function Ensure-PortAvailable([int]$Port) {
    $owners = Get-PortOwners $Port
    if ($owners.Count -eq 0) {
        return
    }

    $ownerText = ($owners -join ", ")
    if (-not $KillExisting) {
        Write-Warn "Port $Port is already used by process id(s): $ownerText"
        $answer = Read-Host "Stop these processes and continue? [y/N]"
        if ($answer -notin @("y", "Y", "yes", "YES")) {
            throw "Port $Port is occupied. Rerun after closing the old service, or pass -KillExisting."
        }
    }

    foreach ($owner in $owners) {
        Write-Warn "Stopping process tree $owner on port $Port"
        Stop-ProcessTree -ProcessId $owner
    }
    Start-Sleep -Milliseconds 500
}

function Wait-HttpOk([string]$Url, [int]$TimeoutSeconds) {
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    $lastError = $null
    while ((Get-Date) -lt $deadline) {
        try {
            $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) {
                return
            }
        } catch {
            $lastError = $_
        }
        Start-Sleep -Milliseconds 400
    }

    if ($lastError) {
        throw $lastError
    }
    throw "Timeout waiting for $Url"
}

function Start-LoggedProcess(
    [string]$FilePath,
    [string]$Arguments,
    [string]$WorkingDirectory,
    [string]$StdoutPath,
    [string]$StderrPath,
    [hashtable]$Environment = @{}
) {
    $psi = [System.Diagnostics.ProcessStartInfo]::new()
    $psi.FileName = $FilePath
    $psi.Arguments = $Arguments
    $psi.WorkingDirectory = $WorkingDirectory
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true

    foreach ($key in $Environment.Keys) {
        $psi.Environment[$key] = [string]$Environment[$key]
    }

    $process = [System.Diagnostics.Process]::new()
    $process.StartInfo = $psi
    $null = $process.Start()

    $stdoutWriter = [System.IO.StreamWriter]::new($StdoutPath, $false, [System.Text.UTF8Encoding]::new($false))
    $stderrWriter = [System.IO.StreamWriter]::new($StderrPath, $false, [System.Text.UTF8Encoding]::new($false))
    $process.add_OutputDataReceived({
        if ($EventArgs.Data -ne $null) {
            $stdoutWriter.WriteLine($EventArgs.Data)
            $stdoutWriter.Flush()
        }
    })
    $process.add_ErrorDataReceived({
        if ($EventArgs.Data -ne $null) {
            $stderrWriter.WriteLine($EventArgs.Data)
            $stderrWriter.Flush()
        }
    })
    $process.BeginOutputReadLine()
    $process.BeginErrorReadLine()

    $process | Add-Member -NotePropertyName StdoutWriter -NotePropertyValue $stdoutWriter
    $process | Add-Member -NotePropertyName StderrWriter -NotePropertyValue $stderrWriter
    return $process
}

function Stop-DemoProcess($process) {
    if ($null -eq $process) {
        return
    }
    if (-not $process.HasExited) {
        Stop-ProcessTree -ProcessId $process.Id
    }
    try { $process.StdoutWriter.Close() } catch {}
    try { $process.StderrWriter.Close() } catch {}
}

if (-not (Test-Path (Join-Path $Root "financial_agent.py"))) {
    throw "financial_agent.py not found. Please run this script from the repository checkout."
}
if (-not (Test-Path (Join-Path $FrontendRoot "package.json"))) {
    throw "frontend/package.json not found."
}

New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
Ensure-PortAvailable -Port $BackendPort
Ensure-PortAvailable -Port $FrontendPort

$python = (Get-Command python -ErrorAction Stop).Source
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source

$backendEnv = @{
    "MOCK_MODE" = "1"
    "EVENT_DELAY_MS" = $EventDelayMs
    "DEEPSEEK_TIMEOUT_SECONDS" = "2"
}
if (-not $UseRealLLM) {
    $backendEnv["DEEPSEEK_API_KEY"] = ""
    $backendEnv["OPENAI_API_KEY"] = ""
}

$backend = $null
$frontend = $null

try {
    Write-Info "Starting backend on http://127.0.0.1:$BackendPort (MOCK_MODE=1, EVENT_DELAY_MS=$EventDelayMs)"
    $backend = Start-LoggedProcess `
        -FilePath $python `
        -Arguments "financial_agent.py" `
        -WorkingDirectory $Root `
        -StdoutPath $BackendLog `
        -StderrPath ($BackendLog + ".err") `
        -Environment $backendEnv

    Wait-HttpOk -Url $BackendHealthUrl -TimeoutSeconds 30

    Write-Info "Starting frontend on $FrontendUrl"
    $frontend = Start-LoggedProcess `
        -FilePath $npm `
        -Arguments "run dev -- --host 127.0.0.1 --port $FrontendPort" `
        -WorkingDirectory $FrontendRoot `
        -StdoutPath $FrontendLog `
        -StderrPath ($FrontendLog + ".err")

    Wait-HttpOk -Url $FrontendUrl -TimeoutSeconds 45

    Write-Host ""
    Write-Host "Ready." -ForegroundColor Green
    Write-Host "Frontend: $FrontendUrl"
    Write-Host "Backend health: $BackendHealthUrl"
    Write-Host "Backend log: $BackendLog"
    Write-Host "Frontend log: $FrontendLog"
    Write-Host ""
    Write-Host "Recommended screenshot setup:" -ForegroundColor Green
    Write-Host "1. Browser zoom: 100%."
    Write-Host "2. Window size: 1440x900 or larger."
    Write-Host "3. Wait until the header status is green before sending a prompt."
    Write-Host "4. Use mouse wheel to zoom the flow canvas, drag the canvas to frame key nodes, then screenshot."
    Write-Host ""
    Write-Host "Core experiment prompts are in docs/thesis_experiment_guide.md"
    Write-Host "Press Ctrl+C in this window to stop both services."
    Write-Host ""

    if (-not $NoBrowser) {
        Start-Process $FrontendUrl
    }

    while ($true) {
        Start-Sleep -Seconds 2
        if ($backend.HasExited) {
            throw "Backend exited. Check $BackendLog and $BackendLog.err"
        }
        if ($frontend.HasExited) {
            throw "Frontend exited. Check $FrontendLog and $FrontendLog.err"
        }
    }
} finally {
    Write-Info "Stopping demo services..."
    Stop-DemoProcess $frontend
    Stop-DemoProcess $backend
}
