# Бір шаңырақ астында

An animated map of the peoples of Kazakhstan: where they live by region and district, and how the numbers changed from 1926 to today.

Page: https://sagimbekov.github.io/kz-peoples-map/

## How it is published

Everything in `site/` is the page. A push to `main` that touches `site/` runs `.github/workflows/pages.yml`, which puts the folder on GitHub Pages. To change the map, edit the files in `site/` and push.

## Stories of peoples

Pick a people that has a story (all seventeen peoples on the main list, from Kazakhs to Chechens) and its card gets a button that opens a long page over the map: how the people came to Kazakhstan, with a map that changes as you scroll, a chart of the censuses, dates, photos and sources. The address `#story-uyg` opens it directly. Six smaller peoples (Karakalpaks, Bashkirs, Ingush, Moldovans, Armenians, Greeks) have stories too: the button sits in their row of the «Others» list (`EXTRA_STORY` in index.html); their stories show figures by region only.

- `site/story.js` and `site/story.css` draw any story; `site/stories/<id>.js` holds one story's text in Kazakh and Russian, its map steps and its sources.
- To add a people, write `site/stories/<id>.js` like `stories/uyg.js` and add the id to `REG` at the top of `story.js`.
- `site/stories/geo-wide.js`: outlines from Europe to the Pacific, for stories with `geo: 'wide'`; same source and method as geo-east.
- `site/stories/geo-east.js`: country outlines for the story maps, Natural Earth 1:50m via world-atlas (public domain), clipped and simplified.
- A story without a hero photo shows the people's name in large letters instead (`hero.art`).
- Photos in `site/stories/img/` are from Wikimedia Commons; their authors and licences are listed at the end of each story.

## Data and borders

- Population by people, region and district at the start of 2026: Bureau of National Statistics of Kazakhstan, table Т-18-08-Г (stat.gov.kz).
- Earlier years: the censuses of 1926–2021. Regional placement for past years uses the 2026 shares and is marked «≈» on the page.
- District outlines of Zhetysu oblast (`site/districts-zhe.js`): © OpenStreetMap contributors, ODbL; simplified from the ten district relations.
- Kazakh names of districts (`site/names-kk.js`): OpenStreetMap `name:kk` where present, the rest translated by hand.
- The counter for today and the years up to 2030 are an estimate at the pace of 2021–2026, not the Bureau's figures; the page marks them «≈».
- Region outlines: `@highcharts/map-collection` (based on data from OpenStreetMap), loaded from jsDelivr under Highsoft's map-collection licence.

## The page of one region: Zhetysu

`site/zhetisu/` (https://sagimbekov.github.io/kz-peoples-map/zhetisu/) is a page of its own for Zhetysu oblast, made to be shown to the akimat: the Bureau's figures for the start of 2026 only, with no estimates of past years and no forecast. It has a dot map of the ten districts, a passport of the region and of each district, the full list of peoples and a «Sources and method» section, in Kazakh and Russian. The address keeps the view: `?lang=ru#panfilov`.

- The passports as PDF (`site/zhetisu/pdf/`) and the link preview (`site/zhetisu/og.jpg`) are made by `node tools/zhetisu-pdf.js` (needs the `playwright` package). Run it again after the figures or the page change.
- The page reads the same data files as the map (`data.js`, `details-2026.js`, `names-kk.js`, `districts-zhe.js`) and draws its own map without D3.
