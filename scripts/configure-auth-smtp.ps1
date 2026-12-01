$ErrorActionPreference = 'Stop'

$projectRef = 'arwywjsqgvnkeuwjcnpo'
$endpoint = "https://api.supabase.com/v1/projects/$projectRef/config/auth"

function ConvertFrom-SecurePrompt {
    param([Parameter(Mandatory)][string]$Prompt)

    $secureValue = Read-Host -Prompt $Prompt -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureValue)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        $secureValue.Dispose()
    }
}

Write-Host 'Configura Gmail SMTP para Supabase Auth.'
Write-Host 'Las credenciales se solicitan de forma oculta y no se guardan en el repositorio.'

$accessToken = ConvertFrom-SecurePrompt 'Token personal de Supabase con acceso al proyecto'
$gmailAddress = Read-Host 'Dirección completa de Gmail'
$smtpPassword = ConvertFrom-SecurePrompt 'Contraseña de aplicación de Google (16 caracteres)'
$smtpPassword = $smtpPassword -replace '\s', ''

if ([string]::IsNullOrWhiteSpace($accessToken) -or [string]::IsNullOrWhiteSpace($smtpPassword)) {
    throw 'El token de Supabase y la contraseña de aplicación de Google son obligatorios.'
}
if ($gmailAddress -notmatch '^[^\s@]+@gmail\.com$') {
    throw 'Usa la dirección completa de Gmail asociada a la contraseña de aplicación.'
}
if ($smtpPassword -notmatch '^[A-Za-z0-9]{16}$') {
    throw 'La contraseña de aplicación de Google debe tener 16 caracteres. Puedes escribirla con o sin espacios.'
}
$headers = @{
    Authorization = "Bearer $accessToken"
    'Content-Type' = 'application/json'
}
$body = @{
    external_email_enabled = $true
    mailer_autoconfirm = $false
    smtp_admin_email = $gmailAddress
    smtp_host = 'smtp.gmail.com'
    smtp_port = '587'
    smtp_user = $gmailAddress
    smtp_pass = $smtpPassword
    smtp_sender_name = 'TimeBank'
    mailer_secure_email_change_enabled = $true
} | ConvertTo-Json

try {
    Invoke-RestMethod -Method Patch -Uri $endpoint -Headers $headers -Body $body | Out-Null
    Write-Host "Gmail SMTP quedó configurado para Auth en el proyecto $projectRef. La confirmación de correo permanece activa."
}
catch {
    throw "No se pudo configurar Gmail SMTP. Revisa el acceso del token, la verificación en dos pasos y la contraseña de aplicación. Detalle: $($_.Exception.Message)"
}
finally {
    $accessToken = $null
    $smtpPassword = $null
    $gmailAddress = $null
    $body = $null
    $headers = $null
}
