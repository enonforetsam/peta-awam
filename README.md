# Peta Awam

A bilingual topic map of Malaysia’s 27 federal ministries and the Prime Minister’s Department. Search in Bahasa Melayu or English, browse six topic routes, explore the [Prime Minister-centred spiderweb](https://enonforetsam.github.io/peta-awam/?view=web), or switch to the alphabetical directory. On small screens, select a topic to see its portfolios around the Prime Minister. The centre represents the office. JPM has its own portfolio node. Each portfolio links to an official portal. Selected records also link to organisation references and everyday tasks.

**[Open Peta Awam](https://enonforetsam.github.io/peta-awam/)**

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory docs` and open `http://localhost:8000`. GitHub Pages serves `/docs` from `main`. The site needs no build, API keys, database or tracking service.

## Sources and scope

The [federal budget roster](https://belanjawan.mof.gov.my/ms/perbelanjaan/) provides the portfolio baseline. Each entry in `docs/portfolios.json` identifies its official portal. Where available, a separate URL opens an official organisation reference. Service shortcuts link directly to their publishers. Map routes, shortened labels and search keywords are editorial navigation aids. The map depicts topics. It does not locate offices or enumerate all subordinate agencies.

The public dataset contains link-directory metadata and original editorial navigation. It excludes scraped descriptions, official logos, private review records and personal data. Source websites retain their own terms. Roster checked 1 December 2026.

## Corrections

[Open an issue](https://github.com/enonforetsam/peta-awam/issues) with the portfolio name, proposed change and official source URL. Include both language labels when suggesting a service. Check that search, language switching and the portfolio link work after editing.
