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

## Illustrated city maps

The default view opens an edge-to-edge 3D map. Search and city controls float above the terrain. Explore contains the map key, topic filter, other views and credits. The expand control enters browser fullscreen where supported. In portrait the overview rotates to fit both cities. The city maps share a continuous cut-paper landscape. Folded tree canopies, terraced card hills and recessed turquoise lakes fill the screen as you pan, rotate and zoom. Ministry miniatures sit on laminated bases, with white logo labels and leader lines to their location dots. The garden and hills are illustrative. Each city retains its own scale and georeferenced anchors. Drag to orbit, pinch or scroll to zoom, or use the city buttons to frame either district. Select a model or its white label to open its ministry profile. Arrow keys rotate and tilt the focused canvas. Home resets the overview.

The scene loads the same building models as the profiles. The self-hosted [Three.js r180 renderer](https://github.com/mrdoob/three.js/tree/r180) uses its [MIT licence](docs/vendor/three-LICENSE.txt). The terrain and model placements share [one layout](docs/world/layout.json). Regenerate the terrain with `python3 tools/paint-atlas-terrain.py` using NumPy and Pillow. The vendor module bundles [this entry point](tools/three-atlas-entry.js) against three@0.180.0 with esbuild in ESM format.

The 2D map opens as an illustrated spread with Kuala Lumpur on the left and Putrajaya on the right. It is also available when WebGL or a scene asset cannot load. Narrow screens stack the two city sheets, with jump buttons and horizontal panning for the detailed maps. Select a miniature or its numbered map-key entry to open the profile. Each sheet pairs original scenic artwork with a north-up illustrated basemap. Roads, parks and water are rendered from OpenStreetMap via the [Atlas Rakyat Malaysia PMTiles archive](https://atlas-rakyat-maps.danial-alias1.workers.dev/malaysia.pmtiles). Location dots and the basemap use the same Web Mercator projection and bounds. Leader lines connect the enlarged miniatures to their geographic dots. Each city has an independent scale. Filled dots identify named buildings and open circles mark complexes or approximate areas. Headquarters city assignments come from official address sources, linked in each profile. The 28 portfolios split into 25 in Putrajaya and three in Kuala Lumpur (KKR, MITI and MINDEF). Perdana Putra is an additional Putrajaya site. Numbering stays fixed when search or topic filters change.

The [coordinate register](docs/locations.js) records the source, WGS84 point, precision and label offset for each site. Putrajaya points use the [Malaysian geographical names gazetteer](https://mygeoname.mygeoportal.gov.my/exportpdf00.jsp?kodnegeri=16). Shared compounds retain a common anchor. Offsets are percentage points of the sheet and affect the miniature only. Basemap data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

[3D overview](https://enonforetsam.github.io/peta-awam/?view=cities) · [Putrajaya](https://enonforetsam.github.io/peta-awam/?view=cities&city=putrajaya) · [Kuala Lumpur](https://enonforetsam.github.io/peta-awam/?view=cities&city=kl)

The six transparent landmark illustrations in [docs/cities](docs/cities) were produced with the built-in ImageGen tool. Gardens and the equestrian park use illustrative scenery. The street and water layers come from the same geographic data as the location projection.

<details><summary>Landmark illustration prompt</summary>

Create ONE transparent PNG production sprite atlas of six hand-painted Malaysian visitor-map vignettes, arranged in an EXACT evenly spaced three-column by two-row grid. Each of the six drawings isolated on genuine transparency, completely inside its cell with generous transparent gutters and no lines dividing the cells. Landscape canvas, six equal square cells. Charming flat cut-paper gouache with fine dark teal ink, strong clear silhouettes, bright sunny tropical zoo visitor guide style. A high oblique view, warm side faces, little landscaped bases, visible at tiny sizes. Top left: the TWO ribbed silver-blue Petronas Twin Towers with one high skybridge, plinth, joyful chartreuse trees. Top middle: a SINGLE tall ivory Kuala Lumpur Tower with its warm rose observation pod and thin spire rising from a tiny forested hill. Top right: a Malaysian urban lake park with curved turquoise shore, coral gazebo and palms. Bottom left: beautiful pink-domed Putra Mosque with tall pink minaret on a small turquoise waterfront, explicitly recognizable Putrajaya, ornate yet boldly graphic. Bottom middle: a lush tropical woodland garden with three very different exaggerated trees, a winding golden path, hibiscus red blossoms. Bottom right: a chestnut horse and little red-roofed equestrian pavilion on a green lawn, bright Malaysian garden. Unified palette of lapis, malachite, lime, flamingo pink, marigold and clay. No writing, labels, typography, digits, sky backgrounds, border, checkerboard or hard square ground tiles. Every vignette independent and wholly contained in its own cell.

</details>

<details><summary>Panorama source and production prompt</summary>

The two landscape plates in [docs/cities](docs/cities) were generated with the built-in ImageGen tool. The numbered markers, logos, ministry miniatures and keys are independently rendered in HTML.

Create a production texture atlas for an original Malaysian illustrated visitor map. One square image composed of exactly TWO equal full-bleed horizontal landscape illustrations stacked vertically, divided at the exact halfway horizontal line, each independent panorama 2:1. No border, no gutter, no text, letters, numbers, pins, emblems or legends. TOP HALF: PUTRAJAYA, jewel-toned turquoise Putrajaya Lake along lower edge winding to the far right, pink-domed Putra Mosque small at far right shoreline, a distant cable-stayed bridge along lower right edge, manicured emerald botanical gardens, pale yellow winding promenades connecting broad light mint and lime lawns, coral flowerbeds, small round tropical tree clusters and palms. BOTTOM HALF: KUALA LUMPUR, a distinctly different warmer terracotta, golden ochre and deep teal urban park panorama, silvery Petronas Twin Towers and KL Tower as a recognizable cluster in upper RIGHT background, coral shophouse roofs, two blue rivers meeting, small historic arched bridges and broad sunlit city blocks and winding cream walkways. For BOTH panoramas use oblique overhead, beautifully art-directed hand-painted flat gouache and subtle screenprint texture, storybook visitor-guide cartography, sunny warm daylight, deep green hand-inked shadows. Tall landmarks and most trees near outer edges. Interiors middle 75 percent mostly broad clear sunlit lawns/plazas with gently winding paths, many sites left quiet so real building miniatures can be placed over them in software. Confident bold shapes, warm pigmented matte print colors, no sky bands, no white borders. No invented ministry buildings, no zoo or animals, no people, no photorealism. Original layouts.

</details>
