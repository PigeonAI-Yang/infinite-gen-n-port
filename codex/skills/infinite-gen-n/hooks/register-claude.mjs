#!/usr/bin/env node
// register-claude.mjs — merge infinite-gen-n hook entries into a settings.json
// (idempotent: re-running adds nothing twice; removal restores the file).
// Usage: node register-claude.mjs <settings.json-path> [--remove]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const settingsPath = process.argv[2];
const remove = process.argv.includes("--remove");
if (!settingsPath) { console.error("usage: node register-claude.mjs <settings.json> [--remove]"); process.exit(2); }

const HOOKS = dirname(fileURLToPath(import.meta.url));
const nodeExe = process.execPath.replace(/\\/g, "\\\\");
const esc = (p) => '"' + p.replace(/\\/g, "\\\\") + '"';

function entry(script) {
  // shell form, explicitly bash-capable command line; exec form would be cleaner
  // but claude settings JSON supports both — use exec form (args) for safety with spaces.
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

let cfg = {};
if (existsSync(settingsPath)) {
  try { cfg = JSON.parse(readFileSync(settingsPath, "utf8")); }
  catch (e) { console.error(`settings.json parse error: ${e.message} — not touching it`); process.exit(1); }
}
if (typeof cfg !== "object" || cfg === null || Array.isArray(cfg)) { console.error("settings.json is not an object — not touching it"); process.exit(1); }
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
if (remove && Object.keys(cfg.hooks).length === 0) delete cfg.hooks;

mkdirSync(dirname(settingsPath), { recursive: true });
writeFileSync(settingsPath, JSON.stringify(cfg, null, 2) + "\n");
console.log((remove ? "removed hooks from " : "registered hooks in ") + settingsPath);
