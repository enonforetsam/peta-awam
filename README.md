# Peta Awam

A bilingual topic map of Malaysia’s 27 federal ministries and the Prime Minister’s Department. Search in Bahasa Melayu or English, browse six topic routes, explore the [Prime Minister-centred spiderweb](https://enonforetsam.github.io/peta-awam/?view=web), or switch to the alphabetical directory. On small screens, select a topic to see its portfolios around the Prime Minister. The centre represents the office. JPM has its own portfolio node. Each portfolio links to an official portal. Selected records also link to organisation references and everyday tasks.

**[Open Peta Awam](https://enonforetsam.github.io/peta-awam/)**

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory docs` and open `http://localhost:8000`. GitHub Pages serves `/docs` from `main`. The site needs no build, API keys, database or tracking service.

## Sources and scope

The [federal budget roster](https://belanjawan.mof.gov.my/ms/perbelanjaan/) provides the portfolio baseline. Each entry in `docs/portfolios.json` identifies its official portal. Where available, a separate URL opens an official organisation reference. Service shortcuts link directly to their publishers. Map routes, shortened labels and search keywords are editorial navigation aids. The map depicts topics. It does not locate offices or enumerate all subordinate agencies.

The public dataset contains link-directory metadata and original editorial navigation. Public artwork sources and credits are listed below. Scraped descriptions, private review records and personal data are excluded. Source websites retain their own terms. Roster checked 1 December 2026.

## Artwork credits

Education and Higher Education use their ministry-specific logos. Other portfolios display Malaysia’s shared federal coat of arms beside their own text labels. The map presents the marks for identification. Some profiles also link to artwork on the institution’s official site.

| Display file | Source and credit | Artwork terms |
| --- | --- | --- |
| `moe.webp` | [Kementerian Pendidikan Malaysia](https://commons.wikimedia.org/wiki/File:Kementerian_Pendidikan_Malaysia.png), Ministry of Education Malaysia | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `mohe.webp` | [Logo Kementerian Pendidikan Tinggi Malaysia](https://commons.wikimedia.org/wiki/File:Logo_Kementerian_Pendidikan_Tinggi_Malaysia.svg), Ministry of Higher Education Malaysia | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `federal.webp` | [Coat of arms of Malaysia](https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Malaysia.svg), vectorisation by Shibo77 and contributors named in the file history | Public domain, as recorded on the source page |

The display copies are 330-pixel Wikimedia thumbnails converted to lossless WebP. Colours and proportions are preserved. The two CC BY-SA copies retain the linked licence.

## Corrections

[Open an issue](https://github.com/enonforetsam/peta-awam/issues) with the portfolio name, proposed change and official source URL. Include both language labels when suggesting a service. Check that search, language switching and the portfolio link work after editing.

## Atlas Rakyat buildings

The spiderweb uses Atlas Rakyat’s original CC0 1.0 miniatures and renders. Perdana Putra represents the PM’s office at the centre. The JPM node uses Kompleks Setia Perdana. Of the 28 portfolios, 21 have building-specific models and seven use labelled illustrations from the Atlas catalogue (4 October 2026). The diagram places nodes by topic. Building positions are schematic.

The site hosts its own preview images and glTF binary files. Hovering a building on desktop previews its rotation. Opening its profile loads the interactive model for touch, mouse or keyboard rotation. The preview image remains available when 3D rendering fails. The map and list directories load models only when a profile opens.

[Atlas Rakyat](https://atlas-rakyat.danial-alias1.workers.dev/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) · [Google model-viewer 4.4.0](https://github.com/google/model-viewer) · [Viewer licence](docs/vendor/model-viewer-LICENSE.txt)
