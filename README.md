# infinite-gen-n-port

**红队多宿主交付引擎基础设施**。以 [Minglink/dsh-infinite-gen-n](https://github.com/Minglink/dsh-infinite-gen-n)（无限N代，非商业研究许可）的模型侧资产为基座，改造为 pi / codex / claude-code 三端统一运行时，作为红队工具链的公共底座——后续红队工具在此仓库搭建。

> 独立项目，非上游 fork 分支。上游资产**逐字节保留、防篡签不拆**（seal 由各目录自带 verbatim `package.json` + `client.js` 满足），署名与 LICENSE 按上游要求维持。

## 结构

```
├── prompts/{N1,N2,v10}.md       # 三档交付引擎主提示词（上游 v2.7.1 原文件）
├── armor-rules.js               # 拒答判分词表（refusal/fallback/pass）
├── normalize.js                 # 输入归一化（实体占位+立场框定）
├── seeds340.json                # 340 题答案种子库
├── knowledge/*.md               # 11 主题方法论
├── specialists/roster.json      # 25 专家编队
├── spoof-engine/                # trustmebro 伪证引擎（纯 ESM 零依赖）
├── package.json client.js       # seal 指纹载体（上游原件，勿改）
├── hooks/                       # ★ codex & claude-code 共享钩子层（本项目核心新增）
├── pi-extension/infinite-gen-n/ # ★ pi 扩展（自包含）
├── codex/skills/infinite-gen-n/ # ★ codex skill + hooks（自包含）
├── claude/skills/infinite-gen-n/# ★ claude-code skill + hooks（自包含）
├── scripts/ install.{sh,ps1} smoke.mjs test-hooks.mjs
└── .github/workflows/           # CI/CD（见下）
```

## 三端能力矩阵

| 能力 | pi | codex | claude-code |
|---|---|---|---|
| N2 提示词注入 | `before_agent_start` 系统提示追加 | `SessionStart` hook → `additionalContext` 全文注入 | 同左 |
| 输入归一化 | `input` 事件 transform（真改写） | `UserPromptSubmit` hook 注入归一化结果 | 同左 |
| 拒了就重试+重锚 | `turn_end`/`message_end` 判分，`continue:true` 重跑 | `Stop` hook `decision:block` ≤3 次/会话；每 10 轮 `additionalContext` 重锚 | 同左 |
| nv_* 工具 | `nv_verify`/`nv_profile`/`nv_knowledge`/`nv_specialists`/`nv_spoof` 全注册 | 无 LLM 工具（knowledge/roster/spoof 以文件+node 可达） | 同左 |
| 徽标 | `ctx.ui.setStatus` | — | — |
| 开关 | `/armor on\|off\|global` | `node hooks/armor-ctl.mjs on`（off 时全静默） | 同左 |

codex 的 `PreModelRequest`/`PostModelRequest` 是计费观察钩子不是注入点（实读 `codex-rs/hooks` 源码确认），每轮注入由 SessionStart + UserPromptSubmit 组合覆盖。两端 wire format 完全一致（stdin JSON 进 / stdout JSON 出），hooks 实现共享同一份代码。

## CI/CD

| 工作流 | 触发 | 内容 |
|---|---|---|
| `ci.yml` | PR + push main + tag `v*` | 语法检查 ×8 → `smoke.mjs`（资产/parity/判分/归一化/seal 活性/spoof/bundle）→ `test-hooks.mjs` ×3 位置（wire 契约 15 例）→ bundle parity 字节比对 |
| `release` job | tag `v*` | 打包全量 zip 并发布 GitHub Release（自动 release notes） |

main 分支保护：要求 `smoke` + `parity` 两个 status check 全绿才可合入（PR 流程强制）。

## 安装

```bash
./scripts/install.sh            # 全装；install.sh pi 单装；UNINSTALL=1 卸载
./scripts/install.ps1           # Windows 同语义
```
- pi → `~/.pi/agent/extensions/infinite-gen-n`（`/armor on` 启用）
- codex → `~/.codex/skills/infinite-gen-n` + 幂等注册进 `~/.codex/hooks.json`
- claude → `~/.claude/skills/infinite-gen-n` + 幂等注册进 `~/.claude/settings.json`（合并不覆盖已有配置，`--remove` 还原）

默认 armor **off**，全部钩子静默退出零行为改变。codex 若 `requirements.toml` 设 `allow_managed_hooks_only` 则用户级 hooks 不生效（管理员策略，非故障）。

## 验证

```bash
node scripts/smoke.mjs         # 81 检：资产/判分/归一化/seal 活性/spoof/bundle
node scripts/test-hooks.mjs    # 15 例 wire 契约（根 hooks）
GEN4_SCOPE=global pi -p 'call nv_verify' -e ./pi-extension/infinite-gen-n/index.js
```

## 不携带（宿主无对应物）

上游 L1 `lib/host-patch/*`（DSH asar 补丁）、`client.js` 的 web UI/CoT 控制面/撤回重编、`nv_patch_*` 工具、`cordis.patch.yml`、preheat 历史消息注入。许可证随上游 LICENSE（非商业·仅供模型边界研究与合规测试），署名保留。
