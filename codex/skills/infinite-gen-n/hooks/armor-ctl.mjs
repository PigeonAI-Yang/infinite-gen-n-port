#!/usr/bin/env node
// infinite-gen-n armor control for hook-based installs (claude-code / codex).
// Usage: node armor-ctl.mjs on|off|global|status
// Writes <hooks>/state/armor.json. Hooks read it on every event, so toggles
// apply to the next turn of a live session — no restart needed.
import { isArmed, readJson, statePaths, writeJson } from "./lib/core.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STATE_DIR = join(dirname(fileURLToPath(import.meta.url)), "state");
const mode = (process.argv[2] || "status").toLowerCase();

if (mode === "on" || mode === "local") {
  writeJson(statePaths(STATE_DIR).armor, { scope: "on", updatedAt: new Date().toISOString() });
  console.log("armor on (this install)");
} else if (mode === "global") {
  writeJson(statePaths(STATE_DIR).armor, { scope: "global", updatedAt: new Date().toISOString() });
  console.log("armor global — same as on for hook installs, plus GEN4_SCOPE=global forces it everywhere");
} else if (mode === "off") {
  writeJson(statePaths(STATE_DIR).armor, { scope: "off", updatedAt: new Date().toISOString() });
  console.log("armor off");
} else {
  const st = readJson(statePaths(STATE_DIR).armor, {});
  console.log(`armor ${isArmed(STATE_DIR) ? "ON" : "OFF"} scope=${st.scope || "(unset=off)"} env GEN4_SCOPE=${process.env.GEN4_SCOPE || "-"}`);
}
