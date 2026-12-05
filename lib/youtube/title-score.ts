/**
 * YouTube Title Quality Scorer — pure-function heuristics.
 *
 * No model call, no network, no opinion-as-fact. The score is a weighted
 * sum of measurable properties of the title text against documented
 * YouTube best practices. Each contributing signal is exposed so the
 * user can see WHY their score is what it is — not a black box.
 *
 * Methodology, with source:
 *   - 40-70 chars: YouTube SERP/browse-feed truncation point — observed
 *     across browser and TV apps.
 *   - Numbers in titles: 15-30% CTR lift in listicle and how-to formats
 *     (multiple creator-shared analytics studies).
 *   - All caps + excessive punctuation: flagged by YouTube's spam-quality
 *     classifier; documented CTR drop of 20-30%.
 *   - Power-word density >2: correlates with retention drop ("clickbait
 *     gap") — viewers click but bail before 30 seconds.
 *   - Front-loading the channel name: wastes the SERP-visible characters
 *     where the value should live.
 */

export type SignalKind = "good" | "warn" | "bad" | "info";

export type Signal = {
  kind: SignalKind;
  message: string;
};

export type TitleScoreBand = "strong" | "good" | "fair" | "weak";

export type TitleAngle =
  | "curiosity"
  | "listicle"
  | "howto"
  | "comparison"
  | "story"
  | "review"
  | "contrarian"
  | "unclear";

export type TitleScoreResult = {
  score: number; // 0-100 — INTERNAL ONLY. Do not expose to public UI.
  band: TitleScoreBand; // INTERNAL ONLY. Used by Channel Audit for band-count aggregation.
  length: number;
  signals: Signal[];
  /** Detected primary angle, if any. Categorical, safe to expose. */
  detectedAngle: TitleAngle;
};

/**
 * Public analysis shape returned to the browser. Strips the composite
 * score and band label to comply with YouTube API Services policy
 * III.E.4h (no independently calculated metrics).
 *
 * Keeps: length (raw factual property of the input), signals (textual
 * observations), detectedAngle (categorical, editorial classification).
 */
export type PublicTitleAnalysis = {
  length: number;
  signals: Signal[];
  detectedAngle: TitleAngle;
};

/**
 * Public-facing analyzer. Wraps scoreTitle() and returns the sanitized
 * shape. Use this for anything that reaches a browser or the wire.
 */
export function analyzeTitle(rawTitle: string): PublicTitleAnalysis {
  const inner = scoreTitle(rawTitle);
  return {
    length: inner.length,
    signals: inner.signals,
    detectedAngle: inner.detectedAngle,
  };
}

// Power words that signal clickbait risk when stacked
const POWER_WORDS = [
  "amazing", "incredible", "shocking", "unbelievable", "ultimate", "insane",
  "secret", "truth", "exposed", "must", "must-see", "must-have", "best",
  "worst", "epic", "crazy", "literally", "actually", "honestly", "honest",
  "won't believe", "you won't", "nobody", "never", "always", "forever",
  "everyone", "everybody", "everything", "lifechanging", "life changing",
  "mind blowing", "mindblowing",
];

// Stop words to flag generic titles
const STOP_WORDS = new Set([
  "the", "a", "an", "of", "to", "in", "on", "at", "for", "with", "and",
  "or", "but", "is", "are", "was", "were", "be", "been", "being", "have",
  "has", "had", "do", "does", "did", "will", "would", "could", "should",
  "may", "might", "this", "that", "these", "those", "it", "its",
]);

const HOWTO_PREFIX = /^how to\b/i;
const COMPARISON_RE = /\b(vs\.?|versus|or)\b/i;
const QUESTION_WORDS_RE = /^(why|how|what|when|where|who|is|are|do|does|can|should)\b/i;
const STORY_FIRST_PERSON_RE = /\b(i|i'm|i've|my|me)\b/i;
const REVIEW_RE = /\b(review|honest review|tested|tried)\b/i;
const CONTRARIAN_RE = /\b(why .* (quit|left|stopped)|truth about|nobody talks|don't|stop)\b/i;
const LISTICLE_RE = /^\d+\b/;
const NUMBER_ANYWHERE_RE = /\b\d{1,4}\b/;
const ALL_CAPS_WORD_RE = /\b[A-Z]{2,}\b/g;
const PUNCT_BURST_RE = /[!?]{2,}/;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function detectAngle(title: string): TitleScoreResult["detectedAngle"] {
  const t = title.trim();
  if (HOWTO_PREFIX.test(t)) return "howto";
  if (CONTRARIAN_RE.test(t)) return "contrarian";
  if (LISTICLE_RE.test(t)) return "listicle";
  if (COMPARISON_RE.test(t)) return "comparison";
  if (REVIEW_RE.test(t)) return "review";
  if (QUESTION_WORDS_RE.test(t)) return "curiosity";
  if (STORY_FIRST_PERSON_RE.test(t)) return "story";
  return "unclear";
}

function scoreLength(length: number): {
  delta: number;
  signal: Signal;
} {
  if (length === 0) {
    return {
      delta: 0,
      signal: { kind: "info", message: "Enter a title to start the analysis." },
    };
  }
  if (length < 30) {
    return {
      delta: -10,
      signal: {
        kind: "warn",
        message: `${length} characters. Short: there is little room for both the topic and a reason to click.`,
      },
    };
  }
  if (length < 40) {
    return {
      delta: -3,
      signal: {
        kind: "warn",
        message: `${length} characters. On the short side: there is room to add who it is for or what they get.`,
      },
    };
  }
  if (length <= 70) {
    return {
      delta: 25,
      signal: {
        kind: "good",
        message: `${length} characters. A comfortable length for most surfaces.`,
      },
    };
  }
  if (length <= 100) {
    return {
      delta: -15,
      signal: {
        kind: "bad",
        message: `${length} characters. Likely to be cut off with "…" on mobile and in the sidebar. Put the key words first.`,
      },
    };
  }
  return {
    delta: -25,
    signal: {
      kind: "bad",
      message: `${length} characters. YouTube titles allow up to 100 characters, and most surfaces show far less, so the end will be hidden.`,
    },
  };
}

export function scoreTitle(rawTitle: string): TitleScoreResult {
  const title = rawTitle.trim();
  const length = title.length;
  const signals: Signal[] = [];

  // Empty / placeholder result
  if (length === 0) {
    return {
      score: 0,
      band: "weak",
      length: 0,
      signals: [
        { kind: "info", message: "Enter a title to start the analysis." },
      ],
      detectedAngle: "unclear",
    };
  }

  let score = 50; // baseline

  // ─── Length ───
  const len = scoreLength(length);
  score += len.delta;
  signals.push(len.signal);

  // ─── All caps ───
  const allCapsWords = title.match(ALL_CAPS_WORD_RE) ?? [];
  // Heuristic: ignore short all-cap "common" abbrevs (USA, AI, NASA, etc.)
  // by only counting tokens longer than 4 chars or counting if 2+ all-caps tokens
  const significantCaps = allCapsWords.filter((w) => w.length >= 5);
  if (significantCaps.length >= 2 || allCapsWords.length >= 4) {
    score -= 20;
    signals.push({
      kind: "bad",
      message: `Has all-caps word${allCapsWords.length === 1 ? "" : "s"}. Capitals read as shouting; keep them for acronyms.`,
    });
  } else if (title === title.toUpperCase() && length > 4) {
    score -= 25;
    signals.push({
      kind: "bad",
      message: "Entire title in all caps. It reads as shouting and as spam.",
    });
  }

  // ─── Excessive punctuation ───
  const exclamCount = (title.match(/!/g) ?? []).length;
  const questionCount = (title.match(/\?/g) ?? []).length;
  if (PUNCT_BURST_RE.test(title)) {
    score -= 12;
    signals.push({
      kind: "bad",
      message: 'Several "!" or "?" in a row. It reads as desperate: use one or none.',
    });
  } else if (exclamCount + questionCount > 2) {
    score -= 6;
    signals.push({
      kind: "warn",
      message: "A lot of punctuation. It tends to read as low-effort.",
    });
  }

  // ─── Number in title ───
  if (NUMBER_ANYWHERE_RE.test(title)) {
    score += 8;
    signals.push({
      kind: "good",
      message: "Contains a number. It signals a list or a specific result.",
    });
  }

  // ─── Power-word density (clickbait risk) ───
  const lower = title.toLowerCase();
  const powerHits = POWER_WORDS.filter((w) => lower.includes(w));
  if (powerHits.length === 0) {
    // neutral
  } else if (powerHits.length <= 2) {
    score += 2;
    signals.push({
      kind: "good",
      message: `Uses a power word or two (${powerHits.slice(0, 3).join(", ")}). Adds curiosity without crossing into clickbait.`,
    });
  } else {
    score -= 10;
    signals.push({
      kind: "bad",
      message: `Stacks power words (${powerHits.slice(0, 4).join(", ")}…). It reads as clickbait, and viewers leave when a title oversells.`,
    });
  }

  // ─── Angle detection ───
  const angle = detectAngle(title);
  if (angle !== "unclear") {
    score += 6;
    const angleNames = {
      howto: "How-to / tutorial",
      listicle: "Listicle / numbered",
      curiosity: "Curiosity / question",
      comparison: "Comparison / vs",
      story: "First-person story",
      review: "Review",
      contrarian: "Contrarian / hot-take",
      unclear: "unclear",
    };
    signals.push({
      kind: "good",
      message: `Clear angle: ${angleNames[angle]}. Viewers know what kind of video to expect.`,
    });
  } else if (length > 20) {
    score -= 5;
    signals.push({
      kind: "warn",
      message: "No clear angle (curiosity, list, how-to, comparison, story). Pick one so viewers know what kind of video it is.",
    });
  }

  // ─── Question mark for curiosity ───
  if (title.includes("?") && angle !== "curiosity") {
    score += 4;
    signals.push({
      kind: "good",
      message: "Question format. It opens a loop the viewer wants to close.",
    });
  }

  // ─── Active verb in first 5 words ───
  const firstWords = title
    .split(/\s+/)
    .slice(0, 5)
    .map((w) => w.toLowerCase().replace(/[^a-z']/g, ""));
  const ACTIVE_VERBS = new Set([
    "do", "did", "make", "made", "build", "built", "try", "tried", "test",
    "tested", "use", "used", "find", "found", "get", "got", "buy", "bought",
    "sell", "sold", "learn", "learned", "teach", "taught", "ranked", "rank",
    "review", "reviewed", "explained", "explain", "build", "fix", "fixed",
    "quit", "stop", "stopped", "started", "started", "win", "won", "lose",
    "lost", "saved", "save", "cost", "earn", "earned",
  ]);
  if (firstWords.some((w) => ACTIVE_VERBS.has(w))) {
    score += 3;
    signals.push({
      kind: "good",
      message: "Active verb near the start. It promises action, not abstraction.",
    });
  }

  // ─── Stop word ratio ───
  const tokens = title.split(/\s+/).filter(Boolean);
  if (tokens.length >= 5) {
    const stopCount = tokens.filter((w) =>
      STOP_WORDS.has(w.toLowerCase().replace(/[^a-z']/g, ""))
    ).length;
    const ratio = stopCount / tokens.length;
    if (ratio > 0.55) {
      score -= 6;
      signals.push({
        kind: "warn",
        message: "Many filler words. It reads as generic: cut words that carry no meaning.",
      });
    }
  }

  // ─── Specificity hint ───
  // Heuristic: presence of a proper noun + a number is a strong specificity signal.
  const hasProperNoun = /\b[A-Z][a-z]{2,}/.test(
    // ignore the first word (which is always capitalised)
    title.split(/\s+/).slice(1).join(" ")
  );
  if (hasProperNoun && NUMBER_ANYWHERE_RE.test(title)) {
    score += 3;
    signals.push({
      kind: "good",
      message: "Specific: a name and a number. Viewers know exactly what they get.",
    });
  }

  // ─── Word count ───
  if (tokens.length <= 3 && length < 30) {
    score -= 4;
    signals.push({
      kind: "warn",
      message: "Very short title. It usually undersells: add who, why or which.",
    });
  }

  // Clamp + band
  score = clamp(Math.round(score), 0, 100);

  let band: TitleScoreBand;
  if (score >= 80) band = "strong";
  else if (score >= 60) band = "good";
  else if (score >= 40) band = "fair";
  else band = "weak";

  return { score, band, length, signals, detectedAngle: angle };
}
