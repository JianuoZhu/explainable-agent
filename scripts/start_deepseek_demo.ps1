param(
    [string]$ApiKey = $env:DEEPSEEK_API_KEY,
    [string]$Model = "deepseek-v4-flash",
    [string]$BaseUrl = "https://api.deepseek.com",
    [string]$MockMode = $env:MOCK_MODE,
    [string]$EventDelayMs = $env:EVENT_DELAY_MS
)

if (Test-Path ".env.local") {
    Get-Content ".env.local" | ForEach-Object {
        $line = $_.Trim()
        if (-not $line -or $line.StartsWith("#") -or -not $line.Contains("=")) {
            return
        }
        $name, $value = $line.Split("=", 2)
        $value = $value.Trim().Trim('"').Trim("'")
        switch ($name.Trim()) {
            "MOCK_MODE" { if (-not $MockMode) { $MockMode = $value } }
            "DEEPSEEK_API_KEY" { if (-not $ApiKey) { $ApiKey = $value } }
            "DEEPSEEK_MODEL" { if ($Model -eq "deepseek-v4-flash") { $Model = $value } }
            "DEEPSEEK_BASE_URL" { if ($BaseUrl -eq "https://api.deepseek.com") { $BaseUrl = $value } }
            "EVENT_DELAY_MS" { if (-not $EventDelayMs) { $EventDelayMs = $value } }
        }
    }
}

if (-not $MockMode) {
    $MockMode = "0"
}

if (-not $EventDelayMs) {
    $EventDelayMs = "700"
}

if (-not $ApiKey) {
    $secureKey = Read-Host -Prompt "DeepSeek API Key" -AsSecureString
    $ApiKey = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
        [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
    )
}

$env:MOCK_MODE = $MockMode
$env:DEEPSEEK_API_KEY = $ApiKey
$env:DEEPSEEK_BASE_URL = $BaseUrl
$env:DEEPSEEK_MODEL = $Model
$env:EVENT_DELAY_MS = $EventDelayMs

python financial_agent.py
