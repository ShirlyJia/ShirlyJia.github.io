# Jia(Shirly) Zhuo

[Portfolio](https://shirlyjia.github.io/) · [中文版](https://shirlyjia.github.io/?lang=zh) · [Contact](https://shirlyjia.github.io/about.html#contact) · [Portfolio PDF · Case studies](https://shirlyjia.github.io/assets/Shirly-Jia-Portfolio.pdf?v=20261224e)

I led the release of developer tools for LimiX at StableAI and work with researchers on the problems teams encounter when they use the model. This portfolio collects the product decisions, experiments and evidence behind that work.

- [Developer platform](https://shirlyjia.github.io/limix.html) covers the first release, data quality, review thresholds and upgrades.
- [Model optimization](https://shirlyjia.github.io/workbench.html) follows prediction problems from business settings to proposed tests and research decisions.
- [Experiments and research](https://shirlyjia.github.io/evaluation.html) includes my own experiments, [paper analysis](https://shirlyjia.github.io/evaluation.html#finjev) and ideas for future comparisons. The [paper library](https://shirlyjia.github.io/paper-library/) is a separate site.
- [About me](https://shirlyjia.github.io/about.html) covers my background, interests and contact details.

## Recount the results

The two CSV files contain anonymized outcomes with reassigned row numbers. They support checking the counts, without original examples, prompts or service identifiers.

| File | Calculation |
| --- | --- |
| [replay.csv](assets/replay.csv) | Sum baseline_correct and final_correct to obtain 189 and 225. For the 93 rows where reranked equals 1, sum downstream_changed_top1 to check whether the last step changed a choice. Blanks indicate the step was not run. |
| [dialogues.csv](assets/dialogues.csv) | Compare each prediction column with gold on the same row. Count 11 wrong-to-right changes and 9 right-to-wrong changes. Group by gold to see the loss in the neutral class. |

## Site

GitHub Pages serves the repository root. Open `index.html` or start a local static server. The interactive examples run in the browser, without authentication or remote model calls. Each topic expands in place and has a permanent link. Earlier home-page bookmarks still open their corresponding sections. English is the default. The Chinese edition uses the same pages with `?lang=zh`.

The opening animation shows folded sheets of data points. A separate skiing illustration appears on the About page. Reduced motion shows the finished scene immediately. The site uses Newsreader, Noto Serif SC, Geist, IBM Plex Mono and Phosphor icons. License files are in `assets/`.
