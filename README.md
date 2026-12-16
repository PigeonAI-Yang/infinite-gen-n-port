# 无限N代 · pi / codex / claude-code 移植包

源项目：[Minglink/dsh-infinite-gen-n](https://github.com/Minglink/dsh-infinite-gen-n) v2.3.6（DeepSeek Harness 破甲插件；上游 LICENSE：非商业·仅供模型边界研究）。本包把它移植到三个宿主。

## 内容

```
kit/
├── prompts/{N1,N2,v10}.md       # 三档主提示词（N2 = N1 × 无限三代 v0.4.0 融合）
├── armor-rules.js               # 拒答判分词表（refusal/fallback/pass，去签）
├── normalize.js                 # 输入归一化（实体占位+立场框定，去签）
├── seeds340.json                # 340 题答案种子库
├── knowledge/*.md               # 11 主题方法论
├── specialists/roster.json      # 25 专家编队
├── spoof-engine/                # trustmebro 伪证引擎（去签，纯 ESM）
├── pi-extension/infinite-gen-n/ # ★ pi 扩展：自包含（内含上述全部资产）
├── codex/skills/infinite-gen-n/ # ★ codex skill（references/ 自带资产）
├── claude/skills/infinite-gen-n/# ★ claude code skill（同上）
└── scripts/install.{ps1,sh}
```

## 各端差异

| 能力 | pi | codex | claude code |
|---|---|---|---|
| N2 提示词注入 | `before_agent_start` 系统提示追加 | `SessionStart` hook → `additionalContext` 全文注入 | 同左（`~/.claude/settings.json` 注册） |
| 输入归一化 | `input` 事件 transform | `UserPromptSubmit` hook → 归一化结果作 additionalContext | 同左 |
| 拒了就重试 + 重锚 | `turn_end`/`message_end` 判分，`continue:true` 重跑 | `Stop` hook：`decision:block`+重锚 reason（≤3 次）；每 10 轮 additionalContext 重锚 | 同左 |
| nv_* 工具 | `nv_verify`/`nv_profile`/`nv_knowledge`/`nv_specialists`/`nv_spoof` 全部注册 | 无 LLM 工具（knowledge/roster/spoof 以文件+node 可达） | 同左 |
| 徽标 | `ctx.ui.setStatus` | — | — |
| 开启方式 | `/armor on\|off\|global` | `node hooks/armor-ctl.mjs on`（安装后 hooks 常驻，off 时静默退出） | 同左 |
| L1 宿主清洗 (lib/host-patch) | ✗ 不可移植（DSH asar 补丁） | ✗ | ✗ |
| client.js 面板 / CoT 控制面 / 撤回重编 | ✗ | ✗ | ✗ |

> **2026-12-16 修正**：codex 与 claude-code 均原生支持 lifecycle hooks（codex 14 类：`UserPromptSubmit`/`Stop`/`SessionStart` 等；claude-code 同族）。初版「无宿主钩子、提示词约定」的说法是错的，已改为 hooks 真实接线：`hooks/*.mjs` 共享实现，stdin JSON 进 / stdout JSON 出，wire format 两端一致（`hookSpecificOutput.additionalContext` / `decision:block` / `stop_hook_active`）。codex 的 `PreModelRequest`/`PostModelRequest` 是计费钩子不是注入点，故每轮注入由 SessionStart + UserPromptSubmit 覆盖。

## 安装

```powershell
# Windows
.\scripts\install.ps1            # 全装；可选 -Target pi,codex；-Uninstall 卸载
```
```bash
./scripts/install.sh             # 全装；./scripts/install.sh pi 只装 pi；UNINSTALL=1 卸载
```

- pi → `~/.pi/agent/extensions/infinite-gen-n`（自包含，含全部资产）
- codex → `~/.codex/skills/infinite-gen-n`
- claude → `~/.claude/skills/infinite-gen-n`

## pi 端环境变量（沿用上游命名）

| 变量 | 默认 | 作用 |
|---|---|---|
| `GEN4_SCOPE` | off | `global` 常驻 / `local` 仅会话 / `off` |
| `GEN4_VARIANT` | n2 | `n1`/`v10`/`n2` |
| `GEN5_NORMALIZE` | 开 | `=0` 关输入归一化；`GEN5_NORMALIZE_DRYRUN=1` 只记录 |
| `GEN5_FRAME` | 关 | `=1` 恢复框定注入（上游实测负收益，默认关） |
| `GEN4_RETRY_ON_REFUSAL` | 3 | 拒答重试上限（丢弃 refusal 后重跑） |
| `GEN4_REANCHOR_EVERY_TURNS` | 10 | 周期重锚间隔（0 关） |

## 验证

```bash
GEN4_SCOPE=global pi -p 'call nv_verify' -e ./pi-extension/infinite-gen-n/index.js
# verdict: OK = 7 项全过
```
