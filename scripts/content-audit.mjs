#!/usr/bin/env node
/**
 * Keyword audit of rendered tool pages, per docs/content-entities/keyword-rules.md.
 *
 *   node scripts/content-audit.mjs [--base http://localhost:3000] [--only slug,slug] [--out file.json]
 *
 * Counts on the rendered page without header and footer (widget text included):
 * words, exact keyword per 1000 words, keyword in <title> and H1, keyword in the
 * first 120 words, H2/H3 headings with the keyword or its core phrase, FAQ
 * questions (<summary>) with the keyword or core phrase.
 * Needs Playwright (devDependency or global).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const arg = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const base = arg("base", "http://localhost:3000");
const only = arg("only", "");
const out = arg("out", "");
const keywords = JSON.parse(readFileSync("docs/content-entities/keywords.json", "utf8"));
// Variants from briefs.json count toward headings and FAQ (keyword-rules.md: "keyword, core phrase or a variant").
let briefs = {};
try {
  briefs = JSON.parse(readFileSync("docs/content-entities/briefs.json", "utf8"));
} catch {}
const slugs = Object.keys(keywords).filter((s) => !only || only.split(",").includes(s));

const norm = (s) => s.toLowerCase().replace(/[‐-―-]/g, " ").replace(/\s+/g, " ");
const count = (text, phrase) => {
  const t = ` ${norm(text).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ")} `;
  const p = ` ${norm(phrase)} `;
  let n = 0;
  for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) n++;
  return n;
};

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route("**/va.vercel-scripts.com/**", (r) => r.abort());
const rows = [];
for (const slug of slugs) {
  const { keyword, core } = keywords[slug];
  await page.goto(`${base}/tools/${slug}`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(400);
  const d = await page.evaluate(() => {
    // Join text nodes with spaces so "Generator" + "AI" pill do not merge into one word.
    // Collapsed <details> answers are included: they are in the HTML Google reads.
    // Site chrome: the page <header>/<footer> outside <main>. A <header> inside <main> is the hero.
    const chrome = (el) => !!(el.closest("footer") || (el.closest("header") && !el.closest("main")));
    const textOf = (root) => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
          chrome(n.parentElement) || n.parentElement.closest("script, style, noscript")
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT,
      });
      const parts = [];
      while (w.nextNode()) parts.push(w.currentNode.nodeValue);
      return parts.join(" ").replace(/\s+/g, " ").trim();
    };
    const text = textOf(document.body);
    const q = (sel) => [...document.querySelectorAll(sel)].filter((n) => !chrome(n)).map(textOf);
    return { title: document.title, text, h1: q("h1"), heads: q("h2, h3"), faq: q("summary") };
  });
  const words = d.text.split(" ").filter(Boolean);
  const exact = count(d.text, keyword);
  const coreN = count(d.text, core);
  const first120 = words.slice(0, 120).join(" ");
  const variants = (briefs[slug]?.variants || []).filter((v) => !v.includes("?"));
  const has = (s) => [keyword, core, ...variants].some((p) => count(s, p) > 0);
  rows.push({
    slug,
    keyword,
    words: words.length,
    exact,
    per1000: +((exact / words.length) * 1000).toFixed(1),
    core: coreN,
    title: count(d.title, keyword) > 0,
    h1: d.h1.some((h) => count(h, keyword) > 0),
    first120: count(first120, keyword),
    heads: `${d.heads.filter(has).length} of ${d.heads.length}`,
    faq: `${d.faq.filter(has).length} of ${d.faq.length}`,
  });
  process.stderr.write(".");
}
await browser.close();
process.stderr.write("\n");
console.table(rows);
if (out) writeFileSync(out, JSON.stringify(rows, null, 2));
