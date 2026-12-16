#!/usr/bin/env node
// register-codex.mjs — merge infinite-gen-n hook entries into a codex hooks.json
// (codex reads <config-dir>/hooks.json next to config.toml; format is identical
//  to claude settings hooks). Idempotent; --remove strips our entries.
// Usage: node register-codex.mjs <hooks.json-path> [--remove]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hooksPath = process.argv[2];
const remove = process.argv.includes("--remove");
if (!hooksPath) { console.error("usage: node register-codex.mjs <hooks.json> [--remove]"); process.exit(2); }

const HOOKS = dirname(fileURLToPath(import.meta.url));
const nodeExe = process.execPath.replace(/\\/g, "\\\\");

function entry(script) {
  return { type: "command", command: nodeExe, args: [join(HOOKS, script)], timeout: script === "session-start.mjs" ? 30 : 10 };
}
const MARKER = "infinite-gen-n";
const WANTED = {
  SessionStart: [{ hooks: [entry("session-start.mjs")] }],
  UserPromptSubmit: [{ hooks: [entry("user-prompt-submit.mjs")] }],
  Stop: [{ hooks: [entry("stop.mjs")] }],
  SessionEnd: [{ hooks: [entry("session-end.mjs")] }],
};

function hasOurs(groups) {
  return (groups || []).some((g) => (g.hooks || []).some((h) => Array.isArray(h.args) && h.args.some((a) => String(a).includes(MARKER)) || String(h.command || "").includes(MARKER)));
}

// codex hooks.json shape: { "description": "...", "hooks": { EventName: [ {matcher?, hooks:[...]} ] } }
let cfg = { description: "infinite-gen-n port hooks", hooks: {} };
if (existsSync(hooksPath)) {
  try {
    const cur = JSON.parse(readFileSync(hooksPath, "utf8"));
    if (cur && typeof cur === "object" && !Array.isArray(cur)) cfg = cur;
  } catch (e) { console.error(`hooks.json parse error: ${e.message} — not touching it`); process.exit(1); }
}
cfg.hooks = cfg.hooks && typeof cfg.hooks === "object" ? cfg.hooks : {};

for (const [event, wanted] of Object.entries(WANTED)) {
  const cur = Array.isArray(cfg.hooks[event]) ? cfg.hooks[event] : [];
  if (remove) {
    const kept = cur.map((g) => ({ ...g, hooks: (g.hooks || []).filter((h) => !(Array.isArray(h.args) && h.args.some((a) => String(a).includes(MARKER))) ) }))
      .filter((g) => (g.hooks || []).length > 0 || g.matcher);
    if (kept.length) cfg.hooks[event] = kept; else delete cfg.hooks[event];
    continue;
  }
  if (hasOurs(cur)) continue;
  cfg.hooks[event] = [...cur, ...wanted];
}

mkdirSync(dirname(hooksPath), { recursive: true });
writeFileSync(hooksPath, JSON.stringify(cfg, null, 2) + "\n");
console.log((remove ? "removed hooks from " : "registered hooks in ") + hooksPath);
