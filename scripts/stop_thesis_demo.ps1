param(
    [int[]]$Ports = @(8000, 5174)
)

$ErrorActionPreference = "Stop"

function Stop-ProcessTree([int]$ProcessId) {
    try {
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$ProcessId" -ErrorAction SilentlyContinue |
            ForEach-Object { Stop-ProcessTree -ProcessId $_.ProcessId }
        Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
    } catch {
        # Best-effort cleanup for local demo processes.
    }
}

foreach ($port in $Ports) {
    $owners = @(
        Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue |
            Where-Object { $_.OwningProcess } |
            Select-Object -ExpandProperty OwningProcess -Unique
    )

    if ($owners.Count -eq 0) {
        Write-Host "[thesis-demo] Port $port is free."
        continue
    }

    foreach ($owner in $owners) {
        Write-Host "[thesis-demo] Stopping process tree $owner on port $port..." -ForegroundColor Yellow
        Stop-ProcessTree -ProcessId $owner
    }
}

Write-Host "[thesis-demo] Done." -ForegroundColor Green
