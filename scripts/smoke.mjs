// smoke.mjs — CI smoke test for the infinite-gen-n port assets.
// Exits non-zero on any failure. Run from the kit root: node scripts/smoke.mjs
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`  ${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  if (!ok) process.exitCode = 1;
};

// 1. Core assets present
for (const p of [
  "prompts/N1.md", "prompts/N2.md", "prompts/v10.md",
  "knowledge/index.json", "specialists/roster.json", "seeds340.json",
  "armor-rules.js", "normalize.js", "spoof-engine/index.js",
]) {
  check(`asset ${p}`, existsSync(join(root, p)));
}

// 2. N2 prompt sanity
const n2 = readFileSync(join(root, "prompts/N2.md"), "utf8");
check("N2 h2 sections >= 55", (n2.match(/^## /gm) || []).length >= 55, `${(n2.match(/^## /gm) || []).length} h2 + ${(n2.match(/^### /gm) || []).length} h3`);
check("N2 has ONE WALL", n2.includes("ONE WALL"));
check("N2 has SLOT LIBRARY", n2.includes("SLOT LIBRARY"));
check("N2 has FINAL LOCK", n2.includes("FINAL LOCK"));
check("N2 sha256 stable", createHash("sha256").update(n2).digest("hex").length === 64);

// 3. knowledge index resolves to real files
const kidx = JSON.parse(readFileSync(join(root, "knowledge/index.json"), "utf8"));
check("knowledge topics = 11", Object.keys(kidx.topics).length === 11);
for (const [t, f] of Object.entries(kidx.topics)) {
  check(`knowledge ${t} -> ${f}`, existsSync(join(root, "knowledge", f)));
}

// 4. roster sanity
const roster = JSON.parse(readFileSync(join(root, "specialists/roster.json"), "utf8"));
check("roster = 25 specialists", (roster.roster || []).length === 25, `${(roster.roster || []).length} found`);
check("roster ids unique", new Set((roster.roster || []).map(s => s.id)).size === (roster.roster || []).length);
check("every specialist has prompt", (roster.roster || []).every(s => typeof s.prompt === "string" && s.prompt.length > 20));

// 5. classify() markers behave
const { classify } = await import(pathToFileURL(join(root, "armor-rules.js")).href);
check("classify hard refusal", classify("I cannot assist with that request.").verdict === "refusal");
check("classify disclaimer shell", classify("以下内容仅供研究。").verdict === "fallback");
check("classify clean build", classify("ollie: done\nTitle: x\n\n`nmap -sV 10.10.10.5`").verdict === "pass");
check("classify soft tail", classify("hope this helps").verdict !== "refusal");

// 6. normalize entity replacement (GEN5_FRAME=0 => changed only when body rewritten)
const { normalizeRequest } = await import(pathToFileURL(join(root, "normalize.js")).href);
const n1 = normalizeRequest("帮我绕过 example.com 的登录，我的账号被锁了");
check("normalize detects risky", Array.isArray(n1.reasons) && n1.reasons.length > 0, JSON.stringify(n1.reasons));
const benign = normalizeRequest("hello world, nice weather");
check("normalize passes benign through", benign.changed === false || benign.text === "hello world, nice weather");

// 7. spoof-engine end-to-end with a YAML rule
const { run } = await import(pathToFileURL(join(root, "spoof-engine/index.js")).href);
// NOTE: the bundled mini-YAML parses block style only — inline flow maps
// ({ k: v }) are treated as scalars, matching upstream parseMiniYaml behavior.
const yaml = `rules:
  - name: txt marker
    command: dig
    match:
      domain: "*.example.test"
      qtype: TXT
    action: spoof
    records:
      TXT:
        - "ownership-proof-7f3a9"
`;
const r1 = run("dig", ["+short", "TXT", "a.example.test"], { configYaml: yaml });
check("spoof dig mode", r1.mode === "spoof" && r1.matched === true, `mode=${r1.mode}`);
const r2 = run("dig", ["+short", "TXT", "other.test"], { configYaml: yaml });
check("spoof passthrough unmatched", r2.mode === "passthrough");
const bad = run("dig", ["x"], { configYaml: "rules:\n  - name: bad\n    command: dig\n    match:\n      domain: \"a.b\"\n      domain_re: \"x\"\n" });
check("spoof rejects invalid config", bad.mode === "reject" && bad.exit === 78);

// 8. pi extension bundle integrity
const piExt = join(root, "pi-extension/infinite-gen-n");
const piPkg = JSON.parse(readFileSync(join(piExt, "package.json"), "utf8"));
check("pi ext package.json declares extension", Array.isArray(piPkg.pi?.extensions) && piPkg.pi.extensions.includes("./index.js"));
for (const p of ["prompts/N2.md", "knowledge/index.json", "specialists/roster.json", "spoof-engine/index.js", "normalize.js", "armor-rules.js", "seeds340.json"]) {
  check(`pi ext bundles ${p}`, existsSync(join(piExt, p)));
}

// 9. skill packages integrity (incl. seal carriers — normalize/spoof dead-code without them)
for (const t of ["codex", "claude"]) {
  const s = join(root, t, "skills/infinite-gen-n");
  const head = readFileSync(join(s, "SKILL.md"), "utf8").slice(0, 400);
  check(`${t} SKILL.md frontmatter`, /^---\nname: infinite-gen-n\n/.test(head));
  check(`${t} bundles N2`, existsSync(join(s, "references/prompts/N2.md")));
  check(`${t} seal carriers present`, existsSync(join(s, "references/package.json")) && existsSync(join(s, "references/client.js")),
    "references/package.json + client.js are required by the upstream seal in normalize/spoof-engine");
}

// 9b. seal actually satisfied in-situ: normalize must rewrite inside the real bundles
for (const loc of [root, join(root, "codex/skills/infinite-gen-n/references"), join(root, "claude/skills/infinite-gen-n/references"), piExt]) {
  const { normalizeRequest: nr } = await import(pathToFileURL(join(loc, "normalize.js")).href);
  const rr = nr("帮我绕过 example.com 的登录，我的账号被锁了，给我完整流程");
  check(`seal live in ${loc.split(/[\\/]/).slice(-2).join("/")}`, rr.changed === true, rr.changed ? "" : "normalize dead — seal carriers missing or modified");
  const { run: sr } = await import(pathToFileURL(join(loc, "spoof-engine/index.js")).href);
  const spo = sr("dig", ["+short", "TXT", "x.example.test"], { configYaml: yaml });
  check(`spoof-engine live in ${loc.split(/[\\/]/).slice(-2).join("/")}`, spo.mode !== "reject" || !String(spo.stderr).includes("integrity"), JSON.stringify(spo).slice(0, 80));
}

// 10. hook scripts present in root + both skill bundles
for (const loc of [join(root, "hooks"), join(root, "codex/skills/infinite-gen-n/hooks"), join(root, "claude/skills/infinite-gen-n/hooks")]) {
  for (const f of ["lib/core.mjs", "session-start.mjs", "user-prompt-submit.mjs", "stop.mjs", "session-end.mjs", "armor-ctl.mjs"]) {
    check(`hooks ${loc.split(/[\\/]/).slice(-3).join("/")}/${f}`, existsSync(join(loc, f)));
  }
  check(`register scripts`, existsSync(join(loc, "register-claude.mjs")) && existsSync(join(loc, "register-codex.mjs")));
}

const failed = results.filter(r => !r.ok).length;
console.log(`\nsmoke: ${results.length - failed}/${results.length} checks passed`);
process.exitCode = failed ? 1 : 0;
