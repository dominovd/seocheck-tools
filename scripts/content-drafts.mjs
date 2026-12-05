#!/usr/bin/env node
/**
 * Copy drafts for tool pages via DeepSeek. Writes proposed edits, never touches pages.
 *
 *   DEEPSEEK_API_KEY=... node scripts/content-drafts.mjs [--only slug,slug] [--dry]
 *
 * Inputs (docs/content-entities/):
 *   briefs.json            per page: keyword, variants, targets, entities, tasks
 *   facts.md               product facts and copy rules every edit must respect
 *   keyword-rules.md       density and placement rules
 * Page source: app/tools/<slug>/page.tsx
 *
 * Output: docs/content-entities/drafts/<slug>.json
 *   { slug, model, edits: [{ find, replace, why, flags[] }], rejected: [...], counts: {before, after} }
 * An edit is rejected when its `find` is not in the file exactly once.
 * Flags mark edits that need a human look (em dash, score words, new numbers, keyword twice in one sentence).
 * Review the drafts, then apply the accepted ones; re-measure with scripts/content-audit.mjs.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const arg = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};

const DIR = "docs/content-entities";
const briefs = JSON.parse(readFileSync(`${DIR}/briefs.json`, "utf8"));
const facts = readFileSync(`${DIR}/facts.md`, "utf8");
const rules = readFileSync(`${DIR}/keyword-rules.md`, "utf8");
const only = arg("only", "");
const slugs = Object.keys(briefs).filter((s) => !only || only.split(",").includes(s));
const model = process.env.DEEPSEEK_MODEL || "deepseek-chat";

function apiKey() {
  if (process.env.DEEPSEEK_API_KEY) return process.env.DEEPSEEK_API_KEY;
  for (const f of [".env.local", ".env"]) {
    if (!existsSync(f)) continue;
    const m = readFileSync(f, "utf8").match(/^DEEPSEEK_API_KEY=(.+)$/m);
    if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  }
  return null;
}

/** Visible copy in a TSX file, roughly: string literals and JSX text, no classNames/imports/hrefs. */
function visibleText(src) {
  const parts = [];
  const body = src.replace(/^import .*$/gm, "");
  for (const m of body.matchAll(/"((?:[^"\\\n]|\\.){12,})"/g)) {
    const s = m[1];
    if (/^[\w\s:/.-]*$/.test(s) && /(^|\s)(text-|bg-|px-|py-|mt-|flex|grid|rounded|border)/.test(s)) continue;
    if (s.startsWith("/") || s.startsWith("http")) continue;
    parts.push(s);
  }
  for (const m of body.matchAll(/>\s*([^<>{}]*[A-Za-z][^<>{}]*)\s*</g)) parts.push(m[1]);
  return parts.join(" ").replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
}

const norm = (s) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
const count = (text, phrase) => {
  const t = norm(text);
  const p = norm(phrase);
  let n = 0;
  for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) n++;
  return n;
};
const occurrences = (hay, needle) => {
  let n = 0;
  for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + 1)) n++;
  return n;
};

function measure(src, b) {
  const text = visibleText(src);
  const words = text.split(" ").filter(Boolean).length;
  const exact = count(text, b.keyword);
  return {
    words_approx: words,
    exact,
    per1000: +((exact / Math.max(words, 1)) * 1000).toFixed(1),
    variants: Object.fromEntries((b.variants || []).map((v) => [v, count(text, v)])),
  };
}

const SYSTEM = `You edit the user-facing English copy of one page of SEO Check Tools (seocheck.tools), a free YouTube SEO tools site.
You return JSON only: {"edits":[{"find":"...","replace":"...","why":"..."}]}.

How edits work:
- "find" is an exact substring of the page source you are given, copied character for character, including JSX entities like &apos; and &quot;. It must occur exactly once in the file. Keep it short: the sentence or string literal you change, plus just enough context to be unique.
- "replace" is the new text for that substring. It must keep the code valid: same quotes, same JSX structure, same entities style (&apos; inside JSX text, plain ' inside double-quoted JS strings).
- Only change user-visible copy: headings, paragraphs, list items, FAQ questions and answers, step titles, CTA text, string constants that render on the page. Never change imports, component names, props other than copy, className, href, slugs, ids, anchors, metadata objects, JSON-LD keys, or numbers that come from constants.
- You may add a new FAQ item or a new list item by replacing the last existing item with itself plus the new one.
- "why" is one short line: which rule or entity the edit serves.

Rules you must follow:
${rules}

Product facts and copy rules (binding; never contradict them, never invent features, numbers, testimonials or user counts):
${facts}`;

async function callDeepSeek(key, user) {
  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 8000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`DeepSeek ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return { content: data.choices?.[0]?.message?.content ?? "", usage: data.usage };
}

function flagsFor(e, b, before) {
  const f = [];
  if (/\u2014/.test(e.replace)) f.push("em dash");
  if (/\b(score|scores|scored|grade|graded|rating|rated|\d+\s?%|percent)\b/i.test(e.replace) && !/\b(score|grade|rating|%|percent)\b/i.test(e.find))
    f.push("score/percent wording added");
  const nums = (s) => new Set((s.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]$/, "")));
  const added = [...nums(e.replace)].filter((n) => !nums(e.find).has(n));
  if (added.length) f.push(`new numbers: ${added.join(", ")}`);
  for (const sentence of e.replace.split(/(?<=[.?!])\s+/)) {
    if (count(sentence, b.keyword) > 1) f.push("keyword twice in one sentence");
  }
  if (/\b(unlock|supercharge|game[- ]changer|revolutionary|ultimate|skyrocket)\b/i.test(e.replace)) f.push("hype word");
  return f;
}

const key = apiKey();
if (!key && !flag("dry")) {
  console.error("Set DEEPSEEK_API_KEY (env or .env.local).");
  process.exit(1);
}
mkdirSync(`${DIR}/drafts`, { recursive: true });

const summary = [];
for (const slug of slugs) {
  const b = briefs[slug];
  const file = `app/tools/${slug}/page.tsx`;
  const src = readFileSync(file, "utf8");
  const before = measure(src, b);
  const user = [
    `Page: /tools/${slug}`,
    `Primary keyword: "${b.keyword}". Variants: ${(b.variants || []).map((v) => `"${v}"`).join(", ")}.`,
    `Now (approximate, from source): ${before.exact} exact uses in ~${before.words_approx} words (${before.per1000} per 1000).`,
    `Targets: ${b.targets}`,
    `Entities to cover (from the Google top results, checked):`,
    ...(b.entities || []).map((x) => `- ${x}`),
    `Verified facts (the only platform facts you may state; keep the wording close, do not add numbers beyond these):`,
    ...(b.facts || []).map((x) => `- ${x}`),
    `Do not state (competitor claims we could not confirm on an official page):`,
    ...(b.do_not_state || []).map((x) => `- ${x}`),
    `Questions searchers ask (for FAQ wording, only where our page can answer truthfully):`,
    ...(b.faq_common || []).map((x) => `- ${x}`),
    `Tasks:`,
    ...(b.tasks || []).map((t) => `- ${t}`),
    ``,
    `Page source (${file}):`,
    "```tsx",
    src,
    "```",
  ].join("\n");

  if (flag("dry")) {
    writeFileSync(`${DIR}/drafts/${slug}.prompt.txt`, `${SYSTEM}\n\n=====\n\n${user}`);
    console.log(`${slug}: prompt written (${user.length + SYSTEM.length} chars)`);
    continue;
  }

  process.stdout.write(`${slug}: `);
  let parsed;
  let usage;
  try {
    const r = await callDeepSeek(key, user);
    usage = r.usage;
    parsed = JSON.parse(r.content);
  } catch (err) {
    console.log(`failed (${err.message})`);
    summary.push({ slug, edits: 0, rejected: 0, flagged: 0, error: err.message });
    continue;
  }

  const edits = [];
  const rejected = [];
  let after = src;
  for (const e of parsed.edits || []) {
    if (typeof e?.find !== "string" || typeof e?.replace !== "string" || !e.find || e.find === e.replace) continue;
    const n = occurrences(src, e.find);
    if (n !== 1) {
      rejected.push({ ...e, reason: n === 0 ? "find not in file" : `find occurs ${n} times` });
      continue;
    }
    if (occurrences(after, e.find) !== 1) {
      rejected.push({ ...e, reason: "overlaps an earlier edit" });
      continue;
    }
    after = after.replace(e.find, e.replace);
    edits.push({ ...e, flags: flagsFor(e, b, before) });
  }
  const afterM = measure(after, b);
  const out = { slug, model, keyword: b.keyword, usage, counts: { before, after: afterM }, edits, rejected };
  writeFileSync(`${DIR}/drafts/${slug}.json`, JSON.stringify(out, null, 2));
  const flagged = edits.filter((e) => e.flags.length).length;
  console.log(`${edits.length} edits, ${rejected.length} rejected, ${flagged} flagged, exact ${before.exact} -> ${afterM.exact}`);
  summary.push({ slug, edits: edits.length, rejected: rejected.length, flagged, exact_before: before.exact, exact_after: afterM.exact, per1000_after: afterM.per1000 });
}
if (!flag("dry")) {
  console.table(summary);
  writeFileSync(`${DIR}/drafts/_summary.json`, JSON.stringify(summary, null, 2));
}
