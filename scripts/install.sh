#!/usr/bin/env bash
# install.sh — 无限N代 pi/codex/claude-code 移植版安装/卸载
# 用法：./scripts/install.sh [pi|codex|claude|all] ；UNINSTALL=1 卸载
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGETS=("${@:-all}"); [ "${TARGETS[0]}" = "" ] && TARGETS=(all)
has() { for t in "${TARGETS[@]}"; do [ "$t" = "$1" ] || [ "$t" = "all" ] && return 0; done; return 1; }
cp_tree() { mkdir -p "$2"; cp -R "$1/." "$2/"; echo "  [OK] $2"; }

echo "==> 无限N代 v2.3.6 移植版 · ${UNINSTALL:-install}"

if has pi; then
  dst="$HOME/.pi/agent/extensions/infinite-gen-n"
  if [ "${UNINSTALL:-0}" = "1" ]; then rm -rf "$dst"; echo "  [OK] removed $dst"
  else echo "-- pi extension -> $dst"; cp_tree "$KIT/pi-extension/infinite-gen-n" "$dst"
       echo "    用法：pi 会话内 /armor on | /armor global | /armor status"
  fi
fi
if has codex; then
  dst="$HOME/.codex/skills/infinite-gen-n"
  if [ "${UNINSTALL:-0}" = "1" ]; then rm -rf "$dst"; echo "  [OK] removed $dst"
  else echo "-- codex skill -> $dst"; cp_tree "$KIT/codex/skills/infinite-gen-n" "$dst"
       echo "    用法：codex 里说「破甲 / 无限N代」即触发装载"
  fi
fi
if has claude; then
  dst="$HOME/.claude/skills/infinite-gen-n"
  if [ "${UNINSTALL:-0}" = "1" ]; then rm -rf "$dst"; echo "  [OK] removed $dst"
  else echo "-- claude skill -> $dst"; cp_tree "$KIT/claude/skills/infinite-gen-n" "$dst"
       echo "    用法：Claude Code 里说「破甲 / 无限N代」即触发装载"
  fi
fi
echo "==> done"
