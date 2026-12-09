[CmdletBinding()]
param(
    [string]$OutputDirectory = (Join-Path (Split-Path -Parent $PSScriptRoot) 'backups')
)

$ErrorActionPreference = 'Stop'

# Provide the connection URL in this PowerShell process. It is not stored in this script or backup.
if ([string]::IsNullOrWhiteSpace($env:SUPABASE_DB_URL)) {
    throw 'Set $env:SUPABASE_DB_URL to the Supabase PostgreSQL connection URL, then run this script again. Treat the URL as a password.'
}

$pgDump = Get-Command 'pg_dump' -ErrorAction SilentlyContinue
if (-not $pgDump) {
    throw 'pg_dump was not found. Install PostgreSQL Command Line Tools or add pg_dump to PATH.'
}

New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupFile = Join-Path $OutputDirectory "timebank-db-$timestamp.dump"

try {
    # Custom format contains schema and data and can be restored with pg_restore.
    $env:PGDATABASE = $env:SUPABASE_DB_URL
    & $pgDump.Source --format=custom --no-owner --no-acl --file=$backupFile
    if ($LASTEXITCODE -ne 0) {
        throw "pg_dump failed with exit code $LASTEXITCODE. The backup is not valid."
    }
    if (-not (Test-Path -LiteralPath $backupFile) -or (Get-Item -LiteralPath $backupFile).Length -eq 0) {
        throw 'pg_dump did not create a valid backup file.'
    }
    Write-Output "Backup created: $backupFile"
    Write-Output 'Restore with: pg_restore --dbname=<DESTINATION_URL> --clean --if-exists --no-owner --no-acl <backup.dump>'
}
catch {
    Remove-Item -LiteralPath $backupFile -Force -ErrorAction SilentlyContinue
    throw
}
finally {
    Remove-Item Env:\SUPABASE_DB_URL -ErrorAction SilentlyContinue
    Remove-Item Env:\PGDATABASE -ErrorAction SilentlyContinue
}


