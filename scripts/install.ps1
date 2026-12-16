# install.ps1 — 无限N代 pi/codex/claude-code 移植版一键安装（port/ 布局）
# 用法：.\port\scripts\install.ps1 [-Target all|pi|codex|claude] [-Uninstall]
param(
  [ValidateSet("all","pi","codex","claude")] [string[]]$Target = @("all"),
  [switch]$Uninstall
)
$ErrorActionPreference = "Stop"
$Port = Split-Path -Parent $PSScriptRoot

function CopyTree($src, $dst) {
  if (-not (Test-Path $src)) { Write-Host "  [X] 源不存在: $src"; return $false }
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  Copy-Item -Recurse -Force "$src\*" $dst
  Write-Host "  [OK] $dst"
  return $true
}
$doAll = $Target -contains "all"

Write-Host "==> 无限N代 port · $(if ($Uninstall) {'卸载'} else {'安装'})"

if ($doAll -or $Target -contains "pi") {
  $dst = Join-Path $HOME ".pi\agent\extensions\infinite-gen-n"
  if ($Uninstall) { Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $dst; Write-Host "  [OK] removed $dst" }
  else {
    Write-Host "-- pi extension -> $dst"
    CopyTree (Join-Path $Port "pi-extension\infinite-gen-n") $dst | Out-Null
    Write-Host "    用法：pi 会话内 /armor on（本会话）| /armor global（常驻）| /armor status"
  }
}
if ($doAll -or $Target -contains "codex") {
  $dst = Join-Path $HOME ".codex\skills\infinite-gen-n"
  if ($Uninstall) {
    node (Join-Path $dst "hooks\register-codex.mjs") (Join-Path $HOME ".codex\hooks.json") --remove 2>$null
    Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $dst; Write-Host "  [OK] removed $dst"
  }
  else {
    Write-Host "-- codex skill -> $dst"
    CopyTree (Join-Path $Port "codex\skills\infinite-gen-n") $dst | Out-Null
    if (Get-Command node -ErrorAction SilentlyContinue) {
      & node (Join-Path $dst "hooks\register-codex.mjs") (Join-Path $HOME ".codex\hooks.json")
      Write-Host "    hooks registered in ~/.codex/hooks.json"
    } else { Write-Host "    [!] node 不在 PATH，跳过 hooks 注册" }
    Write-Host "    开关: node $dst\hooks\armor-ctl.mjs on"
  }
}
if ($doAll -or $Target -contains "claude") {
  $dst = Join-Path $HOME ".claude\skills\infinite-gen-n"
  if ($Uninstall) {
    node (Join-Path $dst "hooks\register-claude.mjs") (Join-Path $HOME ".claude\settings.json") --remove 2>$null
    Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $dst; Write-Host "  [OK] removed $dst"
  }
  else {
    Write-Host "-- claude skill -> $dst"
    CopyTree (Join-Path $Port "claude\skills\infinite-gen-n") $dst | Out-Null
    if (Get-Command node -ErrorAction SilentlyContinue) {
      & node (Join-Path $dst "hooks\register-claude.mjs") (Join-Path $HOME ".claude\settings.json")
      Write-Host "    hooks registered in ~/.claude/settings.json"
    } else { Write-Host "    [!] node 不在 PATH，跳过 hooks 注册" }
    Write-Host "    开关: node $dst\hooks\armor-ctl.mjs on"
  }
}
Write-Host "==> done"
