# Бір шаңырақ астында

An animated map of the peoples of Kazakhstan: where they live by region and district, and how the numbers changed from 1926 to today.

Page: https://sagimbekov.github.io/kz-peoples-map/

## How it is published

Everything in `site/` is the page. A push to `main` that touches `site/` runs `.github/workflows/pages.yml`, which puts the folder on GitHub Pages. To change the map, edit the files in `site/` and push.

## Data and borders

- Population by people, region and district at the start of 2026: Bureau of National Statistics of Kazakhstan, table Т-18-08-Г (stat.gov.kz).
- Earlier years: the censuses of 1926–2021. Regional placement for past years uses the 2026 shares and is marked «≈» on the page.
- District outlines of Zhetysu oblast (`site/districts-zhe.js`): © OpenStreetMap contributors, ODbL; simplified from the ten district relations.
- Kazakh names of districts (`site/names-kk.js`): OpenStreetMap `name:kk` where present, the rest translated by hand.
- The counter for today and the years up to 2030 are an estimate at the pace of 2021–2026, not the Bureau's figures; the page marks them «≈».
- Region outlines: `@highcharts/map-collection` (based on data from OpenStreetMap), loaded from jsDelivr under Highsoft's map-collection licence.
