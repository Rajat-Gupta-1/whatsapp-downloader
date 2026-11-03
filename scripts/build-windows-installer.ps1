param(
    [string]$NodeVersion = '24.22.2',
    [string]$PnpmExecutable = 'pnpm.cmd',
    [string]$CompilerExecutable = ''
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$projectRoot = Split-Path -Parent $PSScriptRoot
$buildRoot = Join-Path $projectRoot ('.build\windows-' + [guid]::NewGuid().ToString('N'))
$payload = Join-Path $buildRoot 'payload'
$cache = Join-Path $projectRoot '.build\cache'
$output = Join-Path $projectRoot 'dist'
$package = Get-Content -LiteralPath (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json
if ($NodeVersion -notmatch '^24\.\d+\.\d+$') { throw 'Use a supported pinned Node 24 LTS version.' }
if ($package.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Installer version must have three numeric parts.' }
New-Item -ItemType Directory -Force -Path $payload,$cache,$output | Out-Null

function Get-VerifiedDownload([string]$Url, [string]$Destination, [string]$Sha256) {
    if (-not (Test-Path -LiteralPath $Destination)) {
        Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $Destination
    }
    $actual = (Get-FileHash -LiteralPath $Destination -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $Sha256.ToLowerInvariant()) { throw "Downloaded checksum differs: $Destination" }
}

function Assert-SignedPublisher([string]$Executable, [string]$PublisherPattern) {
    $signature = Get-AuthenticodeSignature -LiteralPath $Executable
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch $PublisherPattern) {
        throw "Executable signature/publisher verification failed: $Executable"
    }
}

& node (Join-Path $PSScriptRoot 'packaging\build-app-icon.js')
if ($LASTEXITCODE -ne 0) { throw 'Application icon generation failed.' }
Write-Host 'Preparing clean application files (no operator data).'
foreach ($folder in @('src','public')) {
    Copy-Item -LiteralPath (Join-Path $projectRoot $folder) -Destination $payload -Recurse
}
New-Item -ItemType Directory -Path (Join-Path $payload 'config') | Out-Null
Copy-Item -LiteralPath (Join-Path $projectRoot 'config\default-settings.json') -Destination (Join-Path $payload 'config')
foreach ($name in @('package.json','pnpm-lock.yaml','pnpm-workspace.yaml')) {
    Copy-Item -LiteralPath (Join-Path $projectRoot $name) -Destination $payload
}
Add-Content -LiteralPath (Join-Path $payload 'pnpm-workspace.yaml') -Value "`nnodeLinker: hoisted`npackageImportMethod: copy`nignoreScripts: true"
foreach ($name in @('Start Inbox.cmd','Try Demo.cmd','INSTALLATION.txt')) {
    Copy-Item -LiteralPath (Join-Path $projectRoot (Join-Path 'installer' $name)) -Destination $payload
}

Write-Host "Downloading and verifying official Node $NodeVersion x64."
$archiveName = "node-v$NodeVersion-win-x64.zip"
$baseUrl = "https://nodejs.org/dist/v$NodeVersion"
$checksums = (Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl/SHASUMS256.txt").Content
$checksumLine = @($checksums -split "`n" | Where-Object { $_.Trim().EndsWith('  ' + $archiveName) })
if ($checksumLine.Count -ne 1) { throw 'Official runtime checksum was not found.' }
$runtimeArchive = Join-Path $cache $archiveName
Get-VerifiedDownload "$baseUrl/$archiveName" $runtimeArchive (($checksumLine[0] -split '\s+')[0])
$runtimeSource = Join-Path $buildRoot 'node-source'
Expand-Archive -LiteralPath $runtimeArchive -DestinationPath $runtimeSource
$nodeSourceFolder = Join-Path $runtimeSource "node-v$NodeVersion-win-x64"
$nodeSourceExecutable = Join-Path $nodeSourceFolder 'node.exe'
Assert-SignedPublisher $nodeSourceExecutable 'OpenJS|Node.js'
$runtime = Join-Path $payload 'runtime'
New-Item -ItemType Directory -Path $runtime | Out-Null
Copy-Item -LiteralPath $nodeSourceExecutable -Destination $runtime
Copy-Item -LiteralPath (Join-Path $nodeSourceFolder 'LICENSE') -Destination (Join-Path $runtime 'LICENSE.txt')
$bundledNode = Join-Path $runtime 'node.exe'

Write-Host 'Installing locked production dependencies into a flat, portable tree.'
$previousPath = $env:PATH
try {
    $env:PATH = $runtime + ';' + $env:PATH
    & $PnpmExecutable --dir $payload install --prod --ignore-scripts --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { throw 'Production dependency staging failed.' }
} finally { $env:PATH = $previousPath }
# These package-manager files can contain build-machine store paths; they are not runtime files.
foreach ($name in @('pnpm-lock.yaml','pnpm-workspace.yaml','node_modules\.modules.yaml','node_modules\.pnpm-workspace-state-v1.json')) {
    $stagedFile = Join-Path $payload $name
    if (Test-Path -LiteralPath $stagedFile -PathType Leaf) { Remove-Item -LiteralPath $stagedFile }
}
Assert-SignedPublisher (Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe') 'Microsoft'
Write-Host 'Compiling the static Windows folder picker ahead of installation.'
& $bundledNode --input-type=module -e "import path from 'node:path'; import {prepareFolderPicker} from './src/server/folder-chooser.js'; await prepareFolderPicker({}, {outputExecutable:path.join(process.argv[1],'runtime','ClientFolderPicker.exe'),rebuild:true});" $payload
if ($LASTEXITCODE -ne 0) { throw 'Folder picker preparation failed.' }
& (Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe') /nologo /target:winexe /reference:System.Windows.Forms.dll ('/win32icon:' + (Join-Path $payload 'public\logo.ico')) ('/out:' + (Join-Path $payload 'InboxLauncher.exe')) (Join-Path $projectRoot 'installer\InboxLauncher.cs')
if ($LASTEXITCODE -ne 0) { throw 'Quiet launcher compilation failed.' }
& (Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe') /nologo /target:exe ('/out:' + (Join-Path $payload 'runtime\WindowsStartupEntry.exe')) (Join-Path $projectRoot 'installer\WindowsStartupEntry.cs')
if ($LASTEXITCODE -ne 0) { throw 'Windows startup helper compilation failed.' }
& (Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe') /nologo /target:exe /reference:System.Management.dll ('/out:' + (Join-Path $payload 'runtime\AppBrowserRecovery.exe')) (Join-Path $projectRoot 'installer\AppBrowserRecovery.cs')
if ($LASTEXITCODE -ne 0) { throw 'Private browser recovery compilation failed.' }
& $bundledNode (Join-Path $PSScriptRoot 'packaging\payload-manifest.js') $payload
if ($LASTEXITCODE -ne 0) { throw 'Distribution privacy/portability audit failed.' }
& $bundledNode --input-type=module -e "import {createRequire} from 'node:module'; const r=createRequire(process.argv[1]+'/package.json'); r('whatsapp-web.js'); r('qrcode'); r('mime-types'); console.log('Bundled runtime dependencies load successfully.');" $payload
if ($LASTEXITCODE -ne 0) { throw 'Bundled runtime verification failed.' }

if (-not $CompilerExecutable) {
    $compilerFolder = Join-Path $projectRoot '.build\tools\inno-7.1.1'
    $CompilerExecutable = Join-Path $compilerFolder 'ISCC.exe'
    if (-not (Test-Path -LiteralPath $CompilerExecutable)) {
        Write-Host 'Preparing the signed Inno Setup compiler in the private build-tools folder.'
        $compilerInstaller = Join-Path $cache 'innosetup-7.1.1-x64.exe'
        Get-VerifiedDownload 'https://github.com/jrsoftware/issrc/releases/download/is-7_1_1/innosetup-7.1.1-x64.exe' $compilerInstaller '8a5a6711c3766a6e5fb74f280ba0e3551e719ce94538d901fdbd1f8f9920b3f0'
        Assert-SignedPublisher $compilerInstaller 'Pyrsys'
        $compilerProcess = Start-Process -FilePath $compilerInstaller -ArgumentList @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/CURRENTUSER','/NOICONS','/TASKS=',('/DIR="' + $compilerFolder + '"')) -WindowStyle Hidden -Wait -PassThru
        if ($compilerProcess.ExitCode -ne 0) { throw "Compiler preparation failed: $($compilerProcess.ExitCode)" }
    }
}
Write-Host 'Compiling the Windows test installer.'
Assert-SignedPublisher $CompilerExecutable 'Pyrsys|Jordan Russell'
& $CompilerExecutable /Q "/DPayloadDirectory=$payload" "/DOutputDirectory=$output" "/DAppVersion=$($package.version)" (Join-Path $projectRoot 'installer\client-invoice-inbox.iss')
if ($LASTEXITCODE -ne 0) { throw 'Inno Setup compilation failed.' }
$installer = Join-Path $output "WhatsappDownloader-Setup-$($package.version)-x64.exe"
$hash = (Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -LiteralPath ($installer + '.sha256') -Value ($hash + '  ' + (Split-Path -Leaf $installer)) -Encoding ascii
$buildReport = [ordered]@{ Installer=$installer; Sha256=$hash; Payload=$payload; NodeVersion=$NodeVersion; Signed=$false; Status='Test candidate; target-computer acceptance required' }
$buildReport | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $output 'build-report.json') -Encoding utf8
Write-Host "Installer prepared: $installer"
