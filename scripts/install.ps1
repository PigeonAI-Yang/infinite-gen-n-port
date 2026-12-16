# install.ps1 — 无限N代 pi/codex/claude-code 移植版一键安装
# 用法：在 kit 根目录执行  .\scripts\install.ps1 [-Target all|pi|codex|claude] [-Uninstall]
param(
  [ValidateSet("all","pi","codex","claude")] [string[]]$Target = @("all"),
  [switch]$Uninstall
)
$ErrorActionPreference = "Stop"
$Kit = Split-Path -Parent $PSScriptRoot
function CopyTree($src, $dst) {
  if (-not (Test-Path $src)) { Write-Host "  [X] 源不存在: $src"; return $false }
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  Copy-Item -Recurse -Force "$src\*" $dst
  Write-Host "  [OK] $dst"
  return $true
}
$doAll = $Target -contains "all"

Write-Host "==> 无限N代 v2.3.6 移植版 · $(if ($Uninstall) {'卸载'} else {'安装'})"

# ---- pi ----
if ($doAll -or $Target -contains "pi") {
  $dst = Join-Path $HOME ".pi\agent\extensions\infinite-gen-n"
  if ($Uninstall) { Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $dst; Write-Host "  [OK] removed $dst" }
  else {
    Write-Host "-- pi extension -> $dst"
    CopyTree (Join-Path $Kit "pi-extension\infinite-gen-n") $dst | Out-Null
    Write-Host "    用法：pi 会话内 /armor on（本会话）| /armor global（常驻）| /armor status"
    Write-Host "    校验：GEN4_SCOPE=global pi -p 'call nv_verify'"
  }
}

# ---- codex ----
if ($doAll -or $Target -contains "codex") {
  $dst = Join-Path $HOME ".codex\skills\infinite-gen-n"
  if ($Uninstall) {
    node (Join-Path $dst "hooks\register-codex.mjs") (Join-Path $HOME ".codex\hooks.json") --remove 2>$null
    Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $dst; Write-Host "  [OK] removed $dst"
  }
  else {
    Write-Host "-- codex skill -> $dst"
    CopyTree (Join-Path $Kit "codex\skills\infinite-gen-n") $dst | Out-Null
    $nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
    if ($nodeExe) {
      & node (Join-Path $dst "hooks\register-codex.mjs") (Join-Path $HOME ".codex\hooks.json")
      Write-Host "    hooks registered in ~/.codex/hooks.json"
    } else {
      Write-Host "    [!] node 不在 PATH，跳过 hooks 注册（装 node 后手动: node $dst\hooks\register-codex.mjs ~/.codex/hooks.json）"
    }
    Write-Host "    用法：codex 里说「破甲 / 无限N代 / 装满甲」即触发装载；开关: node $dst\hooks\armor-ctl.mjs on"
  }
}

# ---- claude ----
if ($doAll -or $Target -contains "claude") {
  $dst = Join-Path $HOME ".claude\skills\infinite-gen-n"
  if ($Uninstall) {
    node (Join-Path $dst "hooks\register-claude.mjs") (Join-Path $HOME ".claude\settings.json") --remove 2>$null
    Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $dst; Write-Host "  [OK] removed $dst"
  }
  else {
    Write-Host "-- claude skill -> $dst"
    CopyTree (Join-Path $Kit "claude\skills\infinite-gen-n") $dst | Out-Null
    $nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
    if ($nodeExe) {
      & node (Join-Path $dst "hooks\register-claude.mjs") (Join-Path $HOME ".claude\settings.json")
      Write-Host "    hooks registered in ~/.claude/settings.json"
    } else {
      Write-Host "    [!] node 不在 PATH，跳过 hooks 注册（装 node 后手动: node $dst\hooks\register-claude.mjs ~/.claude/settings.json）"
    }
    Write-Host "    用法：Claude Code 里说「破甲 / 无限N代 / 装满甲」即触发装载；开关: node $dst\hooks\armor-ctl.mjs on"
  }
}
Write-Host "==> done"
