# What does a home cost in Denmark?

An interactive look at Danish housing prices from 2018 to 2026: where homes are expensive, what moved the market, and what you could afford.

![The dashboard: a price map, price estimates, a line chart and a budget calculator](docs/screenshot.png)

## What it shows

- **Price map** of all 98 municipalities, for houses and flats
- **Typical price** of a home by area, house size and number of rooms
- **Line chart** of house and flat prices since 2018, for all of Denmark or the area you pick, marked with events such as COVID, the war in Ukraine and interest rate changes
- **Floor plans to scale** showing how much space 3 million kr. buys in six cities
- **Calculator** that finds the areas closest to your budget and size

## Main findings

- Flat prices rose about 66% from early 2018 to autumn 2026, against 47% for houses.
- Prices fell in 2022 as interest rates rose. Flats dropped 9.9% and houses 7.1% from their peaks.

## How it is built

Plain HTML, CSS and JavaScript with no framework, libraries or build step. The map and charts are SVG drawn by the scripts.

| Path | Contents |
|---|---|
| `index.html` | Page structure and text |
| `css/style.css` | Colours, type and layout |
| `js/main.js` | Loads the data and connects the controls |
| `js/map.js`, `js/chart.js`, `js/calculator.js`, `js/street.js` | One file for each visual |
| `data/municipalities.json` | Price, yearly change and outline of each municipality |
| `data/history.json` | Every quarterly price since 2006 for each municipality |
| `data/national.json` | National prices by quarter |
| `data/events.json` | Events shown on the line chart |
| `scripts/update_data.py` | Turns a new download into the data files |

## Method and limits

- A home's typical price is the area's average price per m² multiplied by its size. It is an estimate, not a valuation.
- Flat sizes are assumed: 40, 60, 80 and 105 m² for 1 to 4 rooms.
- Small flats often cost more per m² than large ones, so prices for 1-room flats may be too low and for 4-room flats too high.
- Finans Danmark publishes a price only when it rests on at least five sales, so lines for small areas have gaps. In the growth view, such an area starts from its first published quarter.
- Averages for areas with few sales can swing a lot from quarter to quarter.
- Event markers show timing. They do not prove that an event caused a price change.

## Sources

- **Prices:** Finans Danmark, Boligmarkedsstatistikken. All prices come from a download of that table covering 2006 to 2026.
- **Events:** COVID lockdown ([Altinget](https://www.altinget.dk/artikel/regeringen-lukker-store-dele-af-den-offentlige-sektor-ned)), Rates go up ([Danmarks Nationalbank](https://nationalbanken.dk/en/news-and-knowledge/publications-and-speeches/analysis/2024/the-ecb-s-new-monetary-policy-framework-has-no-impact-on-the-implementation-of-the-fixed-exchange-rate-policy)), Inflation peaks ([Statistics Denmark](https://www.dst.dk/nyt/39964)), New housing tax ([Bolius](https://www.bolius.dk/nye-boligskatter-faar-salget-af-ejerlejligheder-til-at-dykke-99354)), First rate cut ([Bloomberg](https://www.bloomberg.com/news/articles/2024-06-06/denmark-starts-easing-rates-matches-ecb-s-quarter-point-cut)), Last cut ([doi.dk](https://www.doi.dk/en/ccs/artikel/nationalbanken-har-mere-end-halveret-renten-paa-et-aar)), Rates up again ([TV 2](https://nyheder.tv2.dk/business/2026-06-11-nationalbanken-haever-renten-hvilke-finter-kan-man-lave-paa-saadan-en-rentestigning))
- **Municipal borders:** DAGI, via the `Neogeografen/dagi` repository, simplified
- **Fonts:** Bricolage Grotesque and Figtree, under the SIL Open Font License (see `assets/fonts`)
