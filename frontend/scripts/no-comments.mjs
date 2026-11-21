import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, extname, relative, resolve } from "node:path";
import ts from "typescript";

const ROOT = new URL("..", import.meta.url).pathname;
const BASELINE = join(ROOT, ".comment-baseline");
const SKIP_DIRS = new Set(["node_modules", "dist", ".git", "public"]);
const TS_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const DIRECTIVES = [/^\/\/\/\s*<reference/, /@ts-(expect-error|ignore|nocheck)/, /eslint-disable/, /@vite-ignore/, /[#@]__PURE__/, /^\/\*\s*@refresh\s/, /^\/\*\*\s*@type\s/];

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), out);
    } else if (TS_EXT.has(extname(entry.name)) || extname(entry.name) === ".css" || entry.name === "index.html") {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

function lineOf(text, pos) {
  let line = 1;
  for (let i = 0; i < pos; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function scanTs(path, text) {
  const kind = path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind);
  const seen = new Map();
  const add = (ranges) => {
    for (const r of ranges ?? []) seen.set(r.pos, text.slice(r.pos, r.end));
  };
  const jsxShells = [];
  const visit = (node) => {
    if (node.kind === ts.SyntaxKind.JsxText) return;
    if (node.kind === ts.SyntaxKind.JsxExpression && !node.expression) {
      jsxShells.push({ start: node.getStart(sf), end: node.getEnd() });
    }
    add(ts.getLeadingCommentRanges(text, node.getFullStart()));
    add(ts.getTrailingCommentRanges(text, node.getEnd()));
    for (const child of node.getChildren(sf)) visit(child);
  };
  visit(sf);
  return [...seen].map(([pos, body]) => {
    const shell = jsxShells.find((j) => j.start < pos && pos < j.end);
    return shell ? { pos, body, start: shell.start, end: shell.end } : { pos, body, start: pos, end: pos + body.length };
  });
}

function scanBlockComments(text, open, close) {
  const out = [];
  let i = 0;
  while ((i = text.indexOf(open, i)) !== -1) {
    const end = text.indexOf(close, i + open.length);
    const stop = end === -1 ? text.length : end + close.length;
    out.push({ pos: i, body: text.slice(i, stop), start: i, end: stop });
    i = stop;
  }
  return out;
}

function scanFile(file) {
  const text = readFileSync(file, "utf8");
  const rel = relative(ROOT, file);
  const ext = extname(file);
  const raw = ext === ".css" ? scanBlockComments(text, "/*", "*/")
    : ext === ".html" ? scanBlockComments(text, "<!--", "-->")
    : scanTs(file, text);
  const findings = [];
  for (const { pos, body, start, end } of raw) {
    if (DIRECTIVES.some((re) => re.test(body))) continue;
    const first = body.split("\n")[0];
    findings.push({ path: rel, line: lineOf(text, pos), text: body.includes("\n") ? `${first} …` : first, start, end });
  }
  return { text, findings };
}

export function scan() {
  const findings = walk(ROOT).flatMap((file) => scanFile(file).findings);
  return findings.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);
}

function strip(file) {
  let { text, findings } = scanFile(file);
  const ranges = [...new Map(findings.map((f) => [f.start, f])).values()].sort((a, b) => b.start - a.start);
  const isSpace = (c) => c === " " || c === "\t";
  for (const { start, end } of ranges) {
    let lineStart = start;
    while (lineStart > 0 && isSpace(text[lineStart - 1])) lineStart--;
    let lineEnd = end;
    while (lineEnd < text.length && (isSpace(text[lineEnd]) || text[lineEnd] === "\r")) lineEnd++;
    const atLineStart = lineStart === 0 || text[lineStart - 1] === "\n";
    const atLineEnd = lineEnd === text.length || text[lineEnd] === "\n";
    if (atLineStart && atLineEnd) {
      if (lineEnd < text.length) lineEnd++;
      const prevBlank = lineStart === 0 || text[lineStart - 2] === "\n";
      if (prevBlank && text[lineEnd] === "\n") lineEnd++;
      text = text.slice(0, lineStart) + text.slice(lineEnd);
    } else if (atLineStart) {
      text = text.slice(0, start) + text.slice(lineEnd);
    } else {
      text = text.slice(0, lineStart) + text.slice(end);
    }
  }
  writeFileSync(file, text);
  return ranges.length;
}

function readBaseline() {
  if (!existsSync(BASELINE)) return {};
  return Object.fromEntries(
    readFileSync(BASELINE, "utf8").split("\n").filter(Boolean).map((l) => {
      const [path, n] = l.trim().split(/\s+/);
      return [path, Number(n)];
    }),
  );
}

const argv = process.argv.slice(2);
const args = new Set(argv);

if (args.has("--strip")) {
  for (const path of argv.filter((a) => !a.startsWith("--"))) {
    console.log(`${path}: removed ${strip(resolve(process.cwd(), path))} comments`);
  }
  process.exit(0);
}

const findings = scan();

if (args.has("--list")) {
  for (const f of findings) console.log(`${f.path}:${f.line}: ${f.text}`);
  process.exit(0);
}

const counts = {};
for (const f of findings) counts[f.path] = (counts[f.path] ?? 0) + 1;
const baseline = readBaseline();
const raised = Object.keys(counts).filter((p) => counts[p] > (baseline[p] ?? 0)).sort();
const lowered = Object.keys(baseline).filter((p) => (counts[p] ?? 0) < baseline[p]).sort();

if (raised.length) {
  console.error("Comments are banned (see docs/adr/0001-no-code-comments.md). New comments found:");
  for (const p of raised) {
    console.error(`  ${p}: ${counts[p]} comments (baseline ${baseline[p] ?? 0})`);
    for (const f of findings.filter((f) => f.path === p)) console.error(`    ${f.path}:${f.line}: ${f.text}`);
  }
  console.error("Make the code say it, or record the decision in docs/adr/.");
  process.exit(1);
}

if (args.has("--update-baseline")) {
  const body = Object.keys(counts).sort().map((p) => `${p} ${counts[p]}\n`).join("");
  writeFileSync(BASELINE, body);
  console.log(`baseline updated: ${findings.length} comments in ${Object.keys(counts).length} files`);
  process.exit(0);
}

if (lowered.length) {
  console.error("Comments were removed; lock in the progress with `npm run lint:comments -- --update-baseline`:");
  for (const p of lowered) console.error(`  ${p}: ${counts[p] ?? 0} comments (baseline ${baseline[p]})`);
  process.exit(1);
}

console.log(`ok: ${findings.length} grandfathered comments in ${Object.keys(counts).length} files`);
