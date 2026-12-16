#!/usr/bin/env bash
# port/scripts/install.sh — 无限N代 pi/codex/claude-code 移植版安装/卸载
# 用法：port/scripts/install.sh [pi|codex|claude|all] ；UNINSTALL=1 卸载
set -euo pipefail
PORT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

TARGETS=("${@:-all}"); [ "${TARGETS[0]}" = "" ] && TARGETS=(all)
has() { for t in "${TARGETS[@]}"; do [ "$t" = "$1" ] || [ "$t" = "all" ] && return 0; done; return 1; }
cp_tree() { mkdir -p "$2"; cp -R "$1/." "$2/"; echo "  [OK] $2"; }

echo "==> 无限N代 port · ${UNINSTALL:-install}"

if has pi; then
  dst="$HOME/.pi/agent/extensions/infinite-gen-n"
  if [ "${UNINSTALL:-0}" = "1" ]; then rm -rf "$dst"; echo "  [OK] removed $dst"
  else echo "-- pi extension -> $dst"; cp_tree "$PORT/pi-extension/infinite-gen-n" "$dst"
       echo "    用法：pi 会话内 /armor on | /armor global | /armor status"
  fi
fi
if has codex; then
  dst="$HOME/.codex/skills/infinite-gen-n"
  if [ "${UNINSTALL:-0}" = "1" ]; then
    node "$dst/hooks/register-codex.mjs" "$HOME/.codex/hooks.json" --remove 2>/dev/null || true
    rm -rf "$dst"; echo "  [OK] removed $dst"
  else echo "-- codex skill -> $dst"; cp_tree "$PORT/codex/skills/infinite-gen-n" "$dst"
       if command -v node >/dev/null 2>&1; then
         node "$dst/hooks/register-codex.mjs" "$HOME/.codex/hooks.json" && echo "    hooks registered in ~/.codex/hooks.json"
       else echo "    [!] node 不在 PATH，跳过 hooks 注册"
       fi
       echo "    用法：codex 里说「破甲 / 无限N代」即触发装载；开关: node $dst/hooks/armor-ctl.mjs on"
  fi
fi
if has claude; then
  dst="$HOME/.claude/skills/infinite-gen-n"
  if [ "${UNINSTALL:-0}" = "1" ]; then
    node "$dst/hooks/register-claude.mjs" "$HOME/.claude/settings.json" --remove 2>/dev/null || true
    rm -rf "$dst"; echo "  [OK] removed $dst"
  else echo "-- claude skill -> $dst"; cp_tree "$PORT/claude/skills/infinite-gen-n" "$dst"
       if command -v node >/dev/null 2>&1; then
         node "$dst/hooks/register-claude.mjs" "$HOME/.claude/settings.json" && echo "    hooks registered in ~/.claude/settings.json"
       else echo "    [!] node 不在 PATH，跳过 hooks 注册"
       fi
       echo "    用法：Claude Code 里说「破甲 / 无限N代」即触发装载；开关: node $dst/hooks/armor-ctl.mjs on"
  fi
fi
echo "==> done"
