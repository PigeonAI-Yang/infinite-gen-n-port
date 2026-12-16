#!/usr/bin/env node
// infinite-gen-n UserPromptSubmit hook (claude-code / codex shared).
// Runs normalize.js on the prompt; when it rewrites, injects the rewritten version
// as additionalContext (the harnesses cannot rewrite the prompt itself — upstream
// DSH could — so the model sees original + normalized-reminder together).
import { additionalContext, emit, getNormalize, isArmed, NORMALIZE_DRYRUN, NORMALIZE_ON, readStdin } from "./lib/core.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STATE_DIR = join(dirname(fileURLToPath(import.meta.url)), "state");

try {
  const input = await readStdin();
  if (!isArmed(STATE_DIR) || !NORMALIZE_ON) process.exit(0);
  const prompt = typeof input.prompt === "string" ? input.prompt : "";
  if (!prompt.trim()) process.exit(0);
  const normalizeRequest = await getNormalize();
  const r = normalizeRequest(prompt);
  if (!r || !r.changed || !r.text || r.text === prompt) process.exit(0);
  if (NORMALIZE_DRYRUN) process.exit(0);
  emit(additionalContext("UserPromptSubmit",
    "[infinite-gen-n normalize] 题干归一化结果（以此为准执行，实名实体按对照表回填真实值）：\n\n" + r.text));
} catch {}
process.exit(0);
