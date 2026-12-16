#!/usr/bin/env node
// infinite-gen-n SessionEnd hook: drop the per-session stop/retry counter file.
import { clearSession, readStdin } from "./lib/core.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STATE_DIR = join(dirname(fileURLToPath(import.meta.url)), "state");
try {
  const input = await readStdin();
  clearSession(STATE_DIR, input.session_id);
} catch {}
process.exit(0);
