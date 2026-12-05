# content-entities: лог изменений

## 2026-12-05, итерация 1 (ключи и энтити, 20 страниц тулз)

DeepSeek (`deepseek-chat`, scripts/content-drafts.mjs, задачи в briefs.json): 441 правок прошли проверку скрипта, 82 скрипт отбросил (фрагмент не найден один раз). Из 441: 395 применены как есть, 32 с ручной правкой, 14 отброшены. Решения по каждой правке: review-2026-12-05.json (индекс правки в drafts/<slug>.json: "x" отброшена, список замен или "full" = правка изменена).

Отброшено или исправлено:
- Ложные утверждения о функциях: Tag Extractor «через YouTube Data API» (тулза читает страницу видео), счётчик символов у каждого заголовка в Title Generator, «Copy all» в примерах Tag Generator, «compare variants side by side» в Thumbnail Preview, проверка символов < и > в Title Analyzer, «hashtag and tag generator», загрузка 1080p/4K в Thumbnail Downloader, частота загрузок и «track over time» в Competitor Analyzer.
- Склейки вопроса и чужого ответа в FAQ: Niche Check (Shorts + keyword tool), Video Idea Generator (Shorts-вопрос с ответом про серии).
- Переспам ключа: Video Audit (5 вставок ради ключа), CTA-заголовки вида «... with the free YouTube title generator», «free ... free to use».
- Непроверенное: «11-character video ID», список требований YPP сверх порогов, «единственный жёсткий лимит» хэштегов.
- Сломанный JSX: «< and >» в тексте (description, title analyzer), кавычки в строке (embed).
- Даты в американском формате (embed: September 25, 2018; August 15, 2023).

Метаданные, слаги, якоря, href не тронуты.

| Страница | Правок | Как есть | С правкой | Отброшено | Скрипт отбросил | Точная фраза на 1000 | В первых 120 словах | H2/H3 с ключом | FAQ с ключом |
|---|---|---|---|---|---|---|---|---|---|
| niche-check | 22 | 20 | 0 | 2 | 5 | 2.6 → 3.5 | 2 | 4 of 19 | 3 of 11 |
| outlier-finder | 22 | 22 | 0 | 0 | 6 | 1.3 → 4.2 | 2 | 3 of 9 | 4 of 10 |
| competitor-analyzer | 25 | 22 | 2 | 1 | 12 | 3.1 → 7.7 | 2 | 3 of 23 | 3 of 10 |
| channel-audit | 22 | 22 | 0 | 0 | 0 | 5.2 → 9.7 | 3 | 5 of 24 | 3 of 13 |
| video-audit | 31 | 23 | 3 | 5 | 1 | 4.3 → 11.9 | 3 | 5 of 19 | 5 of 12 |
| thumbnail-preview | 22 | 21 | 1 | 0 | 13 | 2.4 → 5.3 | 2 | 0 of 9 | 2 of 10 |
| thumbnail-downloader | 19 | 15 | 3 | 1 | 0 | 2 → 6.9 | 2 | 5 of 10 | 2 of 10 |
| money-calculator | 25 | 22 | 2 | 1 | 0 | 1.9 → 6.2 | 2 | 4 of 15 | 4 of 12 |
| tag-extractor | 24 | 19 | 4 | 1 | 6 | 2.9 → 6.4 | 2 | 2 of 10 | 3 of 10 |
| keyword-tool | 19 | 19 | 0 | 0 | 1 | 6.2 → 8.2 | 3 | 7 of 26 | 7 of 13 |
| channel-id-finder | 25 | 25 | 0 | 0 | 1 | 1.8 → 3.8 | 2 | 4 of 10 | 1 of 10 |
| embed-code-generator | 24 | 20 | 3 | 1 | 6 | 2.2 → 3.2 | 2 | 2 of 12 | 4 of 12 |
| chapter-generator | 21 | 20 | 1 | 0 | 0 | 2.6 → 4.5 | 2 | 6 of 12 | 2 of 11 |
| title-generator | 14 | 11 | 3 | 0 | 2 | 8.8 → 9.6 | 3 | 3 of 25 | 2 of 12 |
| description-generator | 19 | 18 | 1 | 0 | 7 | 2.5 → 4.7 | 2 | 2 of 11 | 3 of 11 |
| tag-generator | 19 | 16 | 3 | 0 | 4 | 1.7 → 5.4 | 2 | 2 of 31 | 2 of 7 |
| hashtag-generator | 22 | 19 | 3 | 0 | 6 | 2.7 → 6.5 | 2 | 3 of 10 | 1 of 10 |
| video-idea-generator | 19 | 17 | 1 | 1 | 8 | 2.1 → 3.8 | 2 | 1 of 11 | 2 of 10 |
| title-score-checker | 22 | 20 | 2 | 0 | 4 | 3.4 → 6.6 | 2 | 4 of 9 | 3 of 10 |
| channel-name-generator | 25 | 24 | 0 | 1 | 0 | 6.4 → 5.4 | 3 | 4 of 26 | 2 of 12 |

Замер: scripts/content-audit.mjs, рендер без шапки и футера, заголовки и FAQ считаются с ключом, core-фразой или вариантом из briefs.json.

Ниже цели (6-10 на 1000, 4-6 заголовков, 3-5 FAQ) после итерации: плотность у niche-check, outlier-finder, thumbnail-preview, channel-id-finder, embed-code-generator, chapter-generator, description-generator, tag-generator, video-idea-generator, channel-name-generator; заголовки у thumbnail-preview, tag-extractor, embed, description, tag-generator, video-idea, title-generator; FAQ у 9 страниц.

Найдено вне контента страниц:
- lib/tools-catalog.ts, outlier-finder: description и metaDescription с «3x or more» / «3× or more».
- lib/youtube/title-score.ts: сообщения сигналов с длинным тире, «CTR drops 20-30% on average», «High stop-word ratio (N%)» (процент против нашего порога).
- app/tools/{analyze,optimize,publish}/page.tsx: длинное тире в meta description хабов.
