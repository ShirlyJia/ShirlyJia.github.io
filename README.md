# Shirly Jia

[Portfolio](https://shirlyjia.github.io/) · [中文版](https://shirlyjia.github.io/?lang=zh) · [Contact](https://shirlyjia.github.io/#contact) · [Portfolio PDF](https://shirlyjia.github.io/assets/Shirly-Jia-Portfolio.pdf?v=20261217c)

I work on tabular foundation models at LimiX. These cases describe the decisions behind an SDK release, the experiments I use to challenge a result and the tools I build for researchers.

- [Who gets to change a cell?](https://shirlyjia.github.io/limix.html) follows a missing-value decision from design review to release criteria.
- [What changed 36 answers?](https://shirlyjia.github.io/evaluation.html) isolates the contribution of a ranking step in a public JevBench development replay.
- [When is research ready for engineering?](https://shirlyjia.github.io/workbench.html) covers project handoffs and a specification for archiving comparable datasets.
- [Weekday research brief](https://shirlyjia.github.io/#library) compares two review budgets using [Table 4 of FinJev](https://arxiv.org/html/2612.07148v1#S4.T4). The [paper library](https://shirlyjia.github.io/paper-library/) stays up to date separately.

## Recount the results

The two CSV files contain anonymized outcomes with reassigned row numbers. They support checking the counts, without original examples, prompts or service identifiers.

| File | Calculation |
| --- | --- |
| [replay.csv](assets/replay.csv) | Sum baseline_correct and final_correct to obtain 189 and 225. For the 93 rows where reranked equals 1, sum downstream_changed_top1 to check whether the last step changed a choice. Blanks indicate the step was not run. |
| [dialogues.csv](assets/dialogues.csv) | Compare each prediction column with gold on the same row. Count 11 wrong-to-right changes and 9 right-to-wrong changes. Group by gold to see the loss in the neutral class. |

## Site

GitHub Pages serves the repository root. Open `index.html` or start a local static server. The interactive examples run in the browser, without authentication or remote model calls. The site uses Geist, IBM Plex Mono and Phosphor icons. License files are in `assets/`.
