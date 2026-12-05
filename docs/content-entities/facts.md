# SEO Check Tools: facts and copy rules for page copy

Checked against the code on 2026-12-05 (lib/tools-catalog.ts, app/api/*/route.ts, lib/ai/*, CLAUDE.md, docs/youtube-api-compliance.md).

## The site

- Name: SEO Check Tools (seocheck.tools). Never call the site "YouTube anything"; tool names like "YouTube Tag Generator" are fine.
- Free tools for YouTube creators. No signup, no account, no browser extension, no OAuth. Only public YouTube data.
- Not affiliated with YouTube or Google.

## Limits per tool (per IP per day, reset at midnight UTC)

- AI generators: Title Generator, Description Generator, Tag Generator, Hashtag Generator, Video Idea Generator, Channel Name Generator: 15 generations a day each. A result that is already cached (same input in the last 24 hours) does not use a generation.
- Tag Generator: the three examples on the page never use a generation.
- Channel Audit: 5 a day. Outlier Finder: 5 a day. Niche Check: 5 a day. Competitor Analyzer: 3 a day. Video Audit: 30 a day.
- Tag Extractor, Keyword Tool, Channel ID Finder: 50 a day.
- Run fully in the browser, no daily limit: Thumbnail Downloader, Thumbnail Preview, Money Calculator, Embed Code Generator, Chapter Generator, Title Analyzer.
- Results are cached for up to 24 hours. YouTube statistics are never kept longer than 30 days.

## What the data tools return (YouTube Data API tools)

- Channel Audit: raw metrics of the channel's last 30 uploads (views, publish dates, subscriber count) and editorial recommendations for titles, descriptions, hashtags and chapters.
- Outlier Finder: videos whose views are well above the channel's own median, shown as two raw numbers side by side (video views and channel median), with AI notes on topic, title and format.
- Competitor Analyzer: a competitor channel's top videos and title patterns.
- Niche Check: a one-word verdict for a topic, plus raw signals from the top search results (median views, how many results were published in the last 30 days).
- Video Audit: title, description, tags, hashtags and chapters of one video, with fix suggestions.

## Binding copy rules (YouTube API compliance, every page)

- Never promise or describe a score, grade, rating, stars, "0-100", "A-F", "SEO score", "virality score", "title score" or any number we compute about a video, channel or title. The page slug youtube-title-score-checker is legacy; the tool is the Title Analyzer and gives signals, not a score.
- No ratios, multipliers or percentages against our own thresholds: not "3x the median", not "175x", not "80% of videos". Say "well above the channel's median" and show two raw numbers.
- No counts of items failing our checks: not "12 of 30 videos have weak titles". Use all / most / several / few. Our sample size is fine ("last 30 uploads").
- No long-term tracking or history of YouTube statistics.
- Every statistic is labelled with a word: "1.2K views", not a bare number.
- Do not reword the DerivedMetricsNotice sentence anywhere.

## Writing rules

- American English, sentence case for headings and buttons.
- No em dashes. Use commas, periods, colons, or a middot.
- Short sentences, concrete. No hype words: unlock, supercharge, game-changer, revolutionary, ultimate, skyrocket.
- Numbers only when they are raw API values, our sample size, our limits above, or an official YouTube limit from the brief's verified facts.
- No invented testimonials, user counts, rankings or "trusted by" claims.
- Platform facts (limits, rules, eligibility) only from the verified facts in the page's brief. If a fact is not in the brief, do not state it.
