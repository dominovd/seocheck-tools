# Keyword rules for seocheck.tools tool pages

Adapted 2026-12-05 from mictoo/docs/content-entities/keyword-rules.md (measured on the Google US top for "audio to text converter": median 11.4 exact uses per 1000 words, 4 headings with the keyword, 2-3 uses in the first 120 words, 3 FAQ questions with the keyword). The YouTube tool niche was not measured the same way; our keywords are 3-5 words long, so the target below sits lower.

## Starting point (2026-12-05, scripts/content-audit.mjs, rendered page without site header and footer)

All 20 tool pages: keyword in title and H1, 1 use in the first 120 words (2 on three pages), 0.9-8.8 exact uses per 1000 words (median about 2.6), 0-3 H2/H3 headings with the keyword or its core phrase, 0-3 FAQ questions with it.

## Rules

**Page keyword.** One exact phrase (the main query, e.g. "youtube tag generator") plus its core phrase without "youtube" ("tag generator") and 3-5 variants from the brief.

**Density.** Exact phrase 6-10 per 1000 words of page text. Never above 15. Core phrase and variants on top, 5-10 per 1000 together.

**Placement.**
- Title and H1: already carry the keyword. Do not touch metadata.
- First 120 words (H1, subtitle, lines under it): 2 uses, one may be the core phrase.
- H2/H3: 4-6 headings with the keyword, core phrase or a variant: how-to steps ("How to use the YouTube tag generator"), what you get, examples, the FAQ heading ("YouTube tag generator FAQ"), the final CTA.
- FAQ: 3-5 questions with the keyword or a variant, phrased like searches: "Is this YouTube tag generator free?", "How do I generate tags for a YouTube video?", "Does the tag generator work for Shorts?".
- Body: at least one use per content block, at most one per sentence, never in two neighbouring sentences.

**Entities.** Each brief lists entities the Google top covers and that fit our tool. Cover the "yes" entities where they fit the existing blocks: a sentence in the right section or a FAQ answer. Do not add a section only to name an entity.

**What not to do.**
- Do not put the keyword where it breaks the sentence.
- No "What is a YouTube tag generator?" style questions written only for the keyword.
- No scores, grades, percentages, multipliers or failure counts (see facts.md).
- No invented reviews, user numbers or rankings.
- Do not change widget text inside components, metadata, slugs, hrefs, anchors, JSON-LD keys.
