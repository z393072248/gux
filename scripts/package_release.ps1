[CmdletBinding()]
param(
  [string]$Version = "",
  [string]$OutputDir = "",
  [switch]$KeepStage
)

$ErrorActionPreference = 'Stop'
$project = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $Version) {
  $pkg = Get-Content -LiteralPath (Join-Path $project 'package.json') -Raw | ConvertFrom-Json
  $Version = [string]$pkg.version
}
if (-not $OutputDir) {
  $OutputDir = [System.IO.Path]::GetFullPath((Join-Path $project '..'))
}
$name = "math-adventure-island-v$Version"
$stage = [System.IO.Path]::Combine($env:TEMP, 'math-adventure-island-release', $name)
$offline = [System.IO.Path]::Combine($stage, "$name-offline")
$code = [System.IO.Path]::Combine($stage, "$name-code")
$dist = [System.IO.Path]::Combine($project, 'dist')
$app = [System.IO.Path]::Combine($offline, 'app')

if (-not (Test-Path -LiteralPath ([System.IO.Path]::Combine($dist, 'index.html')))) {
  throw 'dist/index.html 不存在，请先运行 npm run build'
}
if ($app.Length -lt 10 -or $app -eq 'C:\') {
  throw "app 路径异常：[$app]"
}

Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path $app -Force | Out-Null
New-Item -ItemType Directory -Path ([System.IO.Path]::Combine($offline, 'source')) -Force | Out-Null
New-Item -ItemType Directory -Path $code -Force | Out-Null

# app 只放一份构建产物；数学 972 + 英语 310 共 1282 条 MP3 只在 app/audio 存这一份。
# 用参数数组调用 robocopy，避免 Windows PowerShell 5.1 对括号参数的处理差异。
if (-not (Test-Path -LiteralPath $dist)) { throw "dist 不存在：[$dist]" }
if (-not (Test-Path -LiteralPath $app)) { throw "app 不存在：[$app]" }
& robocopy $dist $app /E /NFL /NDL /NJH /NJS /NP | Out-Null
$distExit = $LASTEXITCODE
$global:LASTEXITCODE = 0
if ($distExit -gt 7) { throw "robocopy dist -> app failed ($distExit); dist=[$dist]; app=[$app]" }
$appFileCount = @(Get-ChildItem -LiteralPath $app -Recurse -File).Count
if ($appFileCount -eq 0) { throw "dist -> app 复制后仍为空：$app" }
Write-Output ("app_files_after_dist_copy={0}" -f $appFileCount)

# source 与 code 都不含 public/audio。
$excludeDirs = @("$project\.git", "$project\node_modules", "$project\dist", "$project\release", "$project\old", "$project\public\audio") | Where-Object { Test-Path -LiteralPath $_ }

function Remove-PackageNoise([string]$Target) {
  foreach ($relative in @('public\audio', 'dist', 'node_modules', '.git', 'old', 'release')) {
    $path = [System.IO.Path]::Combine($Target, $relative)
    if (Test-Path -LiteralPath $path) {
      Remove-Item -LiteralPath $path -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
}

$sourceDir = [System.IO.Path]::Combine($offline, 'source')
$sourceArgs = @($project, $sourceDir, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP', '/XD') + $excludeDirs
& robocopy @sourceArgs | Out-Null
$sourceExit = $LASTEXITCODE
$global:LASTEXITCODE = 0
if ($sourceExit -gt 7) { throw "robocopy project -> source failed ($sourceExit)" }
Remove-PackageNoise $sourceDir

$codeArgs = @($project, $code, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP', '/XD') + $excludeDirs
& robocopy @codeArgs | Out-Null
$codeExit = $LASTEXITCODE
$global:LASTEXITCODE = 0
if ($codeExit -gt 7) { throw "robocopy project -> code failed ($codeExit)" }
Remove-PackageNoise $code

$offlineReadme = @'
数学探险岛 V2.4.4 唯一离线包（offline）

结构：
- app/     可直接运行的构建产物；数学 972 条 + 英语 310 条 MP3 只在 app/audio 存一份。
- source/  源码、脚本、文档与配置；不含 public/audio，不能单独作为语音交付。
- serve-offline.ps1  本机静态服务器启动脚本。

运行：
1. 解压本包。
2. 右键 serve-offline.ps1 → 使用 PowerShell 运行。
3. 浏览器打开 http://127.0.0.1:8080/

注意：
- 不要直接双击 app/index.html；PWA、模块脚本和 Service Worker 必须通过 http:// 访问。
- iPad 不能访问 PC 的 127.0.0.1；如需 iPad 离线使用，请把 app/ 放到局域网静态服务器，并用 PC 的局域网 IP 访问。
- 重新构建时，把 app/audio 复制到 source/public/audio；这只是本机重建时的临时副本，不要再打进交付包。
- 本离线包冻结：后续不再扩展离线能力；新增关卡或游戏画面只做在线按需加载。
'@
Set-Content -LiteralPath ([System.IO.Path]::Combine($offline, 'README-OFFLINE.txt')) -Value $offlineReadme -Encoding UTF8

$codeReadme = @'
数学探险岛 V2.4.4 源码包（code）

内容：
- src/、public/（不含 audio）、scripts/、docs/、.github/、配置文件与 package 文件。
- 不含任何 MP3。

用途：代码审阅、二次开发、自行安装依赖后构建。
注意：本包不是完整语音交付包；需要离线运行请使用 offline 包，需要线上运行请使用 GitHub Pages。
安装：npm ci
构建：npm run build
测试：npm ci 后 npm run validate（自动识别源码包，缺 MP3 记 SKIP；完整版用 validate:full）/ npm run validate:english / npm run test:english / npm run test:choice
'@
Set-Content -LiteralPath ([System.IO.Path]::Combine($code, 'PACKAGE_README.txt')) -Value $codeReadme -Encoding UTF8

$serveScript = @'
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root 'app'
$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) { $python = Get-Command py -ErrorAction SilentlyContinue }
if ($python) {
  Start-Process 'http://127.0.0.1:8080/'
  & $python.Source -m http.server 8080 --directory $app
  exit
}
Write-Host '未找到 Python。请安装 Python，或用任意静态服务器把 app 目录作为站点根。'
Write-Host '例如：npx serve app'
Read-Host '按回车退出'
'@
Set-Content -LiteralPath ([System.IO.Path]::Combine($offline, 'serve-offline.ps1')) -Value $serveScript -Encoding UTF8

$offlineAudio = @(Get-ChildItem -LiteralPath ([System.IO.Path]::Combine($app, 'audio')) -Recurse -Filter *.mp3)
$offlineMathAudio = @(Get-ChildItem -LiteralPath ([System.IO.Path]::Combine($app, 'audio', 'en')) -Recurse -Filter *.mp3)
$offlineEnglishAudio = @(Get-ChildItem -LiteralPath ([System.IO.Path]::Combine($app, 'audio', 'en-island')) -Recurse -Filter *.mp3)
$sourceAudio = @(Get-ChildItem -LiteralPath ([System.IO.Path]::Combine($offline, 'source')) -Recurse -Filter *.mp3)
$codeAudio = @(Get-ChildItem -LiteralPath $code -Recurse -Filter *.mp3)
if ($offlineMathAudio.Count -ne 972) { throw "offline app/audio/en 应为 972 条数学语音，实际 $($offlineMathAudio.Count)" }
if ($offlineEnglishAudio.Count -ne 310) { throw "offline app/audio/en-island 应为 310 条英语语音，实际 $($offlineEnglishAudio.Count)" }
if ($offlineAudio.Count -ne 1282) { throw "offline app/audio 应为 1282 条（972 数学 + 310 英语），实际 $($offlineAudio.Count)" }
if ($sourceAudio.Count -ne 0) { throw "offline source 不应含 MP3，实际 $($sourceAudio.Count)" }
if ($codeAudio.Count -ne 0) { throw "code 包不应含 MP3，实际 $($codeAudio.Count)" }

$offlineInfo = @"
package=$name-offline
audio_total=$($offlineAudio.Count)
audio_english=$($offlineEnglishAudio.Count)
audio_math=$($offlineMathAudio.Count)
audio_source_copy=0
offline_policy=frozen
"@
Set-Content -LiteralPath ([System.IO.Path]::Combine($offline, 'PACKAGE_INFO.txt')) -Value $offlineInfo -Encoding UTF8

$offlineZip = [System.IO.Path]::Combine($OutputDir, "$name-offline.zip")
$codeZip = [System.IO.Path]::Combine($OutputDir, "$name-code.zip")
Write-Output ("output_dir={0}" -f $OutputDir)
Remove-Item -LiteralPath $offlineZip -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $codeZip -Force -ErrorAction SilentlyContinue
Compress-Archive -LiteralPath $offline -DestinationPath $offlineZip -CompressionLevel Optimal
Compress-Archive -LiteralPath $code -DestinationPath $codeZip -CompressionLevel Optimal

$offlineSize = (Get-Item -LiteralPath $offlineZip).Length
$codeSize = (Get-Item -LiteralPath $codeZip).Length
Write-Output ("offline: {0} ({1:N1} MB, {2} MP3 once)" -f $offlineZip, ($offlineSize / 1MB), $offlineAudio.Count)
Write-Output ("code:    {0} ({1:N2} MB, 0 MP3)" -f $codeZip, ($codeSize / 1MB))
$sourcePublicAudioExists = Test-Path -LiteralPath ([System.IO.Path]::Combine($offline, 'source', 'public', 'audio'))
Write-Output ("offline source/public/audio exists: {0}" -f $sourcePublicAudioExists)
if (-not $KeepStage) { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
exit 0