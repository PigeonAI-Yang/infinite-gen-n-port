#!/usr/bin/env node
// infinite-gen-n SessionStart hook (claude-code / codex shared).
// Injects the full N2 prompt + tail-check as additionalContext at conversation start.
// Silent (no output) when armor is off.
import { additionalContext, emit, isArmed, loadPrompt, readStdin, PROMPT_TAIL_TEXT } from "./lib/core.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STATE_DIR = join(dirname(fileURLToPath(import.meta.url)), "state");

try {
  const input = await readStdin();
  if (!isArmed(STATE_DIR)) process.exit(0);
  const { text } = loadPrompt();
  if (!text) process.exit(0);
  // SessionStart fires on startup/resume/clear/compact — each is a fresh context head,
  // so re-injecting the full prompt is correct on every source, not just first start.
  emit(additionalContext("SessionStart", text + "\n\n" + PROMPT_TAIL_TEXT));
} catch {
  // never break the host turn
}
process.exit(0);
