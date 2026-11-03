param([switch]$Demo)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)

try {
    $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
    $bundledNode = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
    if ($nodeCommand) { $nodeExecutable = $nodeCommand.Source }
    elseif (Test-Path -LiteralPath $bundledNode) { $nodeExecutable = $bundledNode }
    else { throw 'Install Node.js 22.13 or later, then launch the inbox again: https://nodejs.org/' }

    & $nodeExecutable -e "const [major, minor] = process.versions.node.split('.').map(Number); if (major < 22 || (major === 22 && minor < 13)) process.exit(1);"
    if ($LASTEXITCODE -ne 0) { throw 'This app requires Node.js 22.13 or later.' }

    if (-not (Test-Path -LiteralPath 'node_modules\whatsapp-web.js')) {
        Write-Host 'Installing dependencies. Chrome or Edge will be used for WhatsApp Web.'
        $env:PUPPETEER_SKIP_DOWNLOAD = 'true'
        $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
        $pnpmCommand = Get-Command pnpm.cmd -ErrorAction SilentlyContinue
        $bundledPnpm = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\bin\fallback\pnpm.cmd'
        $env:PATH = (Split-Path -Parent $nodeExecutable) + ';' + $env:PATH
        if ($pnpmCommand) { & $pnpmCommand.Source install --ignore-scripts --frozen-lockfile }
        elseif (Test-Path -LiteralPath $bundledPnpm) { & $bundledPnpm install --ignore-scripts --frozen-lockfile }
        elseif ($npmCommand) { & $npmCommand.Source install --ignore-scripts }
        else { throw 'npm was not found. Reinstall Node.js with npm included.' }
        if ($LASTEXITCODE -ne 0) { throw 'Dependencies could not be installed. Check the internet connection and try again.' }
    }
    if ($Demo) { & $nodeExecutable src/main.js --demo }
    else { & $nodeExecutable src/main.js }
    exit $LASTEXITCODE
} catch {
    Write-Host "`nCould not start the inbox: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
