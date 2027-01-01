# CityMETER Housing Estate — data method

What the numbers on the page are, where they come from, how they were built and what they are not. Release 0.3.0,
data read 18 November 2026 (`meta.readOn`). Every figure below is a fixture of this snapshot (tests), never a UI
constant: the page computes it from the data.

## 1. Sources

| Source | What it gives | How it reaches the page |
|---|---|---|
| Research master “CityMETER Housing Estate Thailand — Research Master 2026-11-18” (a Google Sheet of the research team; registry `research.TH.housing_estate`, group Land; its address is not published) | The DOL records of the CityMETER production snapshot (`23_NATIONAL_MASTER`, `12_PRODUCTION_SOURCE`), the researched projects (`01_PROJECTS`), publishers (`02_COMPANIES`), brands (`03_BRANDS`), events (`04_RECENT`), house types (`05_TAXONOMY`), legal links (`21_PROJECT_LEGAL_LINKS`), project–record pairs (`24_SOURCE_MATCHES`), reference pins (`27_MAP_REFERENCES`), issuer facts (`28_ISSUER_FACTS`), province coverage (`15_PROVINCE_COVERAGE`) | The owner's .xlsx export of the whole workbook (SHA-256 `meta.exportSha256`), every tab converted to CSV with exact cell values (`scripts/xlsx-to-csv.py`, per-tab SHA-256 in `meta.tabs`), then `scripts/build-data.py` |
| CityMETER production estate layer (`https://landometer.com/v3/citymeter?d=estate`, API `…/citymeter-v3/estate/info/lv0`) | The national and per-province record and raw plot totals the build must equal | Receipts read 18 Nov 2026 (`meta.checks.productionLv0Equal`: URL, SHA-256, time) |
| Department of Lands website (`https://www.dol.go.th/land/<id>/`) | The public page of each record (linked, never copied) | The record's 18-digit website id, as production carries it |
| Developers' websites, notices and listed companies' reports | Project pages and catalogues, labels and starting prices as shown, legal roles, annual-report facts, launch events | Public https links in `data/portfolio.json` |
| OpenStreetMap (ODbL, © OpenStreetMap contributors; OSM base 2026-11-18 06:10 UTC, `meta.osm`) | Approximate estate extents | `scripts/match-extents.py` on the residential areas round the pins (§6) |
| CityMETER · Transit (`montri-th/transit`, release `transit-data-2026-10-31-r1`) | Rail stations, operating and under construction | Joined by id, commit and SHA-256 in `meta.context.rail` |
| CityMETER production boundaries (`data/area-index.json`, `data/provinces.geojson`; district outlines of `montri-th/school data/frames` at build time) | The 77 provinces and 928 districts, names in Thai and English | As the University and School demos carry them |

## 2. Two grains, never added to each other

**Records** — one DOL website allocation record of the CityMETER production snapshot (19,753). A record is a
registration on the DOL website, not a village: one estate can hold several records (phases, zones), and records are
never merged. A record carries the plots it reports, by type, and the production district and province it is counted in
(production's query boundary, not an address), and the point CityMETER production draws for it (§2a). A record is drawn
as a record, never as a project.

**Projects** — one entry of a developer's own catalogue the research team collected (1,538, from 65 publishers and 391
brands). A project carries its name, brand, publisher, house type, the labels and starting price the page showed, the
launch the research team found, and — for 798 — a reference pin. A project carries no plots: it never adds to a
district's or a province's measure.

A project and a record are **paired** only as the research team paired them (`24_SOURCE_MATCHES`): 373 pairs, each
named by how it was found — confirmed by the research team (1), name, developer and address agree (20), name and parcel
agree (6), name and publisher agree (346). The 321 pairs the research team still holds stay out. A pair is shown as a
pair of a record and a project, never as one place or as the project's size.

## 2a. Where a record is drawn (release 0.2.0)

Owner 2026-11-18 15:28: why production estates are missing despite likely complete coordinates.

- **Source.** CityMETER production's estate layer (`layer-estate-poi`): the point production draws for every DOL record,
  read from its public tiles, one district at a time (`…/estate/info/estate/{z}/{x}/{y}?inTileType=DISTRICT&inTileId=…`)
  at zoom 11, where a tile unit is about 4.8 m (`scripts/fetch-record-points.py`, `scripts/build-record-points.py`;
  2,861 tiles read 2026-11-18 08:48 UTC, their SHA-256 in one receipt hash, `data/record-points.json` `meta`). Every one
  of the 19,753 records has a point; each lies in the box of the production district the record is counted in.
- **What the points are.** 10,987 distinct points: 7,714 records stand alone at theirs; 12,039 share a point with
  other records (two phases of one estate, or records production put at one place), up to 102 records at one point.
  The research master labels the role of production's coordinate `district_centroid_proxy` (from production's
  schema); the points themselves are mostly not centroids. Observed fact, for the research team's 228 pairs where the
  record has a point and the project a pin: production's point lies a median 23 m from the project's pin (25 % within
  3 m, 75 % within 137 m; 184 of 228 within 300 m) — a median 13 m for records alone at their point (125 of 138 within
  300 m), 37 m for records at a shared point (59 of 90).
- **Rules.** The point is production's: this build never moves, merges or snaps one. Records at one point stay separate
  records: the map draws one mark per point with the count of its records, and the open record's panel names every
  other record at its point (“จุดเดียวกับอีก N รายการ”). A record's mark is a neutral bullseye, never a house-type cue,
  from zoom 9.5; the plot type and the finder narrow the marks as they narrow the table; the chosen province's marks
  are in the focus style, the others quiet.
- **An open record** is framed on its extent (§2b, or a paired project's, §6) by the camera its width gives it, else on
  its point in the model preset, the buildings round it drawn as round a project (§6, `js/regions.js`), and lights the drawn buildings in its extent (§2b), else in the extent of a project the
  research team paired with it (§6).

## 2b. A record's extent (release 0.3.0)

Owner 2026-11-18 15:28: spatially match buildings to each housing estate boundary; highlight every 3D building inside as in University; 16:40, with the extract:
ระบุที่เก็บข้อมูล OSM รุ่นล่าสุด.

- **Source.** The owner's OpenStreetMap extract of Thailand (Geofabrik `thailand-latest.osm.pbf`, OSM base 2026-11-12
  21:23 UTC, 330,174,243 bytes, SHA-256 `92cd031a…034c`; `data/record-extents.json` `meta.extract`), read with pyosmium
  by `scripts/match-record-extents.py`: closed ways and multipolygons tagged `landuse=residential`, `landuse=construction`
  or `place=neighbourhood|quarter`, of 2,000 m² – 3 km² — 32,214 areas. ODbL-1.0, © OpenStreetMap contributors.
- **The join.** A record's production point (§2a) is looked up in the areas that hold it or lie within 30 m of it. An
  area becomes the record's extent when it carries the record's name (a name score of 0.86 or more, or one whole name of
  six letters or more holding the other, the words every estate shares set aside, numbers never differing) — the
  smallest such area that holds the point, else the nearest within 30 m — or, without a name, when it is the smallest
  area holding the point, every record it holds is one estate, their plots fit it (80 – 650 m² of area per plot: the
  5th–90th percentile of the 1,512 areas their own name confirms) and, where the DOL page states the allocated land
  (5,215 records the research team read, a check never copied), the area is 0.2 – 4 times it.
- **What it gives.** 2,694 records take an extent (2,377 by name, 317 by size) in 1,992 areas; 10 more light a paired
  project's. Refused: 1,560 records whose area carries another estate's name, 446 whose area shares only the road or
  district words of its name, 333 records of one estate whose plots do not fit an unnamed area, 1,162 in an unnamed area
  of several estates or at a point production gave several estates. For the 49 pairs where both the record and its
  paired project have an extent, both are the same OpenStreetMap area.
- **Projects.** A project without an extent of its own takes the extent of a record the research team paired with it
  (63 projects; 202 projects now have an extent).
- **The page** draws the open record's extent in the selection stroke, lights the drawn buildings in it as for a project
  (§6) and says “กรอบราว N ไร่”; OpenStreetMap joins the provenance line. An extent is a picture of where the estate is,
  never a deed, a legal boundary or a land size.

## 3. The measure

Two measures, switched together on the map, the legend, the labels, the Aha, the ranks and the charts
(`js/model.js#METRICS`):

- **แปลงจัดสรร (plots, default)** — the sum of the plots the records report, `li.supply` (Location Intelligence
  Profile for LDS 0.9.7: an available supply quantity). A record's plots are its own total where its plots by type
  (detached, semi-detached, row house, shophouse, vacant plot, other — `12_PRODUCTION_SOURCE` G–L) add up to it
  (`selected_reported_plot_total`). The 13 records whose total the research team holds (`พักใช้`) and the 58 that
  report no total are not counted in the plots; they are counted as records. Total: 2,689,640 plots (production's raw
  total 2,689,950).
- **รายการ (records)** — the DOL records, LDS `count`. Total: 19,753.

A **plot type** filter narrows the measure to the plots of that type and the records that report it (a record that
reports two types is in both). The **house plots** of the Aha's second bar are detached + semi-detached + row-house
plots (2,335,133).

Never: a count of villages, finished houses, households or residents; a sales status; a market size; a density.

## 4. Areas

Each record is counted in the production district (เขต/อำเภอ) and province production gives it (`23_NATIONAL_MASTER`
M, N): 395 districts and all 77 provinces hold a record. The build checks every province's records and raw plots against
`15_PROVINCE_COVERAGE` and the production lv0 receipt and stops on any difference. A province or district without a
record under the filters is a measured zero of this snapshot (EVID-05), never “no estate”.

On the map the provinces are filled (`js/provinces.js`); with a province chosen, its districts carry the measure as
chips at their label points (no district outlines are drawn), the chip's swatch a 41-sample ramp over the province's
districts.

## 4a. Subdistricts (แขวง/ตำบล)

A district opens into its subdistricts: `at=BKK/S/103902`. The codes, the names and the outlines are those CityMETER · Administrative Area publishes (`../administrativearea/data/subdistricts/<CODE>.json`, format `citymeter-subdistricts/1`), read by relative URL one province at a time and never copied here. They are frames for navigation and counting, not an official boundary certificate.

- **Where a record stands.** A record stands where CityMETER production draws it (`data/record-points.json`); one whose point lies in another district than the one it is counted in stays with its district. Nothing is placed by the name of a place or by an address, and no record is moved to another district.
- **This release.** 19,752 of 19,753 records stand in a subdistrict (100.0%). The others: 1 have a point in another district than the one they are counted in.
- **The sum.** The subdistricts of a district plus “ไม่ระบุแขวง/ตำบล” are the figure the page shows for the district, in each measure the level opens for (`tests/sublevel.test.js`).
- **Not known is not zero.** A subdistrict without a record reads as none only when every record of the district has a place; otherwise it is hatched, because one of them may stand there. Records whose value nobody recorded add nothing and are named apart.
- **Measures.** It opens for both measures, plots and records, and follows the plot type on view.
- **Colours and figures.** The page's own scale over the subdistricts of the open district (`js/sublevel.js` gives `buildAreaModel` and the district panel an index of subdistricts). No figure per square kilometre.

## 5. Projects and pins

- **Pin** — the reference pin the research team selected from the publisher's own evidence (`27_MAP_REFERENCES`, the
  default layer; roles: the publisher's project pin, a marker on the official page, the developer's official data, the
  marketing material's location, the directions destination). **Coordinates from Google Maps never enter the data:** 58
  default pins whose source is a Google Maps link stay off the map (`meta.counts.pinsOffMap`). 798 projects are drawn.
- **District of a pin** — the production district that holds the point, at build time (district outlines of
  `montri-th/school`); the project's province is that district's, else the province its source names.
- **Labels and launch** — what the source showed when the research team read it (`01_PROJECTS` E, F), never a sales
  status the page asserts; a launch “in the window” lies within 18 Nov 2023 – 18 Nov 2026 by the research team's check.
- **Starting price** — the starting price the page showed (million baht), never compared, averaged or ranked.
- **Legal entities** — roles a notice, a brochure, an EIA record or a company report gives (`21_PROJECT_LEGAL_LINKS`,
  usable rows only, legal-entity names only), shown with the source; never a land register. **Parents** — the
  parent company the research team found with its date. **Issuer facts** — a listed company's annual-report lines
  (`28_ISSUER_FACTS`). **Events** — launches and presales a company reported (`04_RECENT`).

## 6. Extents (OpenStreetMap)

An extent is an OpenStreetMap area tagged `landuse=residential` (or construction, `residential=*`, a named neighbourhood)
whose name is the project's and that holds its pin (or lies within 30 m of it): `scripts/match-extents.py` normalises
the names (Thai digits, generic words such as หมู่บ้าน/โครงการ/village), requires a name score of 0.86 inside (0.96 outside),
never matches names whose numbers differ (another phase or soi) by name alone, keeps areas of 2,000 m² – 3 km², and gives
an area claimed by projects of different names to the best-named one only (two entries of one name may share it).
139 projects have an extent (OSM base `meta.osm.base` of `data/extents.json`). The page shows **“กรอบราว N ไร่”** (m² ÷ 1,600), never a deed, a legal boundary or a land
size; the extents file credits “© OpenStreetMap contributors” under ODbL-1.0.

The drawn buildings whose interior point stands in the open project's extent are lit in the active-layer colour
(`js/extent-buildings.js`), as an open campus lights its buildings in CityMETER · University; they are never counted on
screen (the number drawn depends on the device's map budget). Inside the open project's extent the map draws the richer
source (`js/massing.js#countOwn`, release 0.1.1): CityMETER Building V4 when its buildings standing there number at least
1.15 × the OpenStreetMap buildings a CityMETER unit would replace there — the units' own rule, applied to the extent as a
unit of its own — else OpenStreetMap (new estates are often mapped in OpenStreetMap before they appear in V4).

## 7. Context

Rail: the nearest operating station and the nearest station under construction within 2 km of a pin (straight line,
`meta.context.rail`); a station opens the projects within 1 km. Buildings: OpenStreetMap, or CityMETER Building V4 where
a CityMETER unit of `data/building-units/` holds the ground (the Hotel units, extended round the University campuses;
726 of the 798 pins stand in an evaluated unit).

## 7a. Over time (0.4.0, time-series plan TS-24)

- **Launches (project grain, series kind S5):** the projects of the developers' catalogues by the year the research team found them launched (`site.launch`, a year or a month; 134 of 1,538 projects), counted in the country, the project's province and its district (`js/trend-view.js#launchDocs`, in the browser from the projects the page holds). A mark is a year with at least one launch; the counts are in the table; the projects are listed under it (at most 12 shown, the rest in the table of projects). The research team checked launches from 18 Nov 2023 to 18 Nov 2026 (`meta.window`), and the line under the chart names that window. The years before the window are a segment of their own, defined as projects launched before the window and still in a developer's catalogue when it was read — projects sold out and taken off a catalogue are not there — so the chart draws the break at 2024, the window's first whole year, and says both definitions. A launch is the catalogue's own launch, never a permit, news or inspection date (§5). Launches never touch the records' measure (plots or records), and a year with more launches does not say that the estate market grew: no direction word.
- **People (area context):** people in the register by month, CityMETER · Administrative Area's shared file of the province (`../administrativearea/data/trend/population-pack/<CODE>.json`, relative to the page, the measure `population` of the province's pack since citymeter-shell 0.7.4; built from CityMETER production's civil-register figures, its `DATA_METHOD.md` §16), with the shared module's pieces, on the overview and on a district. A month the source lacks is `no_data`, a month counted short `suppressed`, never 0; a file that does not load is said once (`PARTIAL.trend`).
- **On screen:** “โครงการเปิดตัวตามปี” and “บริบทพื้นที่: คนรายเดือน” before the view's one provenance line, which gains their sources (“ปีเปิดตัวจากบัญชีโครงการ”, the population file with the day it was read).
- **Not yet:** production's yearly flood history (2011–2024) as risk context waits for a read of production's flood `/info` (time-series plan TS-24).

## 8. Privacy and what is not published

An allocator is named only when its name carries a legal-entity form (8,532 names); the other 2,961 records show no
allocator. Not copied (`meta.excludedFields`): review queues, identity statuses and scope-review results, review groups,
issue flags, registration numbers, the raw JSON of the DOL pages, researcher notes, internal sheet and Drive URLs, the
research master's coordinate-role labels, event ids. Production's own point for each record is published (§2a), read
from production's public estate layer. The research master, its cells, its export and its address, and
the dataset registry's address are never committed (`tests/release.test.js` knows them only by SHA-256). DOL pages are
public; their reuse terms are not stated (`07_PRODUCTION`): the page links them and copies no page content.

## 9. Rebuild

```sh
python3 -I scripts/xlsx-to-csv.py <export.xlsx> <tabs-dir>
python3 -I scripts/match-extents.py <venues.csv> <pairs.txt> --sha <sha256> --out <match.json>   # OSM pairs from the browser
python3 -I scripts/build-data.py --tabs <tabs-dir> --xlsx <export.xlsx> --index data/area-index.json \
  --frames <school>/data/frames --frames-ref "montri-th/school@<commit> data/frames" --transit <transit checkout> \
  --production <receipts-dir> --osm-match <match.json> --osm-geom <geom.txt> --osm-geom-sha <sha256> --out data
python3 -I scripts/fetch-record-points.py --out <points-dir>          # production's point of every record (§2a)
python3 -I scripts/build-record-points.py --fetched <points-dir>      # → data/record-points.json
python3 -I scripts/match-record-extents.py --pbf <thailand.osm.pbf> --tabs <tabs-dir>   # → data/record-extents.json (§2b)
npm test
```

The build stops on a changed header, an unknown word, a total that differs from production or the province coverage,
or a plot breakdown that does not add up.

## Names, links and people round a point (release 0.4.14)

- **A name typed.** The list under the search box is made in the browser from the data of this page (`js/find.js`) and from the names of provinces, districts and subdistricts of CityMETER · Administrative Area (`data/market/names.json`). A name written another way, on the other keyboard layout or with a word one or two keys off is still found; a guess stands apart under its own heading. A press opens the view the name means, and nothing in the data changes.
- **People round a point.** About how many people live within a distance of a point comes from CityMETER · Resident: the registered people of November 2026, shared over the buildings that should be homes, in squares of about 180 m. It is an estimate, rounded to two figures. It says nothing about who passes by, who buys, or tenants and workers registered elsewhere.
- **Kept places.** A place kept with «เก็บ» stays in the reader's own browser; which place it is, is never sent.

## Counting the use of the page (release 0.4.15)

When the page is left, one line of numbers goes to citymeter.pages.dev itself: which page, its language, a small or a wide screen, opened from another page of the site, by a link or by itself, first time, again or often, the seconds it was on screen, and how many times something was opened, found by typing, shared, kept, compared or followed (`js/shell/tally.js` holds the whole list). There is no name of a place in it, no words typed, no address, no code for a reader or a device, and no cookie; nothing ties one line to another. The lines are kept for up to three months, and totals after that. A line under the answer says so and turns it off for that browser; a browser that asks not to be tracked is not counted, and neither is a copy of the page on another site.

## Where they gather, and what stands round them (release 0.4.16)

- **Neighbourhoods.** 270 places where 3,574 of this page's projects stand together, from `data/market/zones/housingestate.json` of CityMETER · Administrative Area (its DATA_METHOD, section 28). They are drawn from the points of this page; the outline follows the buildings, about 11 m outside them, and is a draft: no administrative area, and no name of its own unless the registry of neighbourhoods has one. Standing near is an observation, not a cause.
- **What stands round them** (`why`): up to 900 places of this kind, each set against two businesses of another kind in the same district, like it inside or outside a shopping centre. Only what differs clearly is said, with the middle value of either side.
- **Where it is heading.** Registered people of the subdistrict (Department of Provincial Administration) since December 2018, and the middle of a projection to December 2030. Never the people who pass by, and no forecast of this kind of place.

## How the published page receives the register (release 0.4.17)

- **The whole country first.** Every record with what a view of the country needs: its name, its area, its figures, and its point rounded to two decimals of a degree (about 1 km). Counts, lists, searches and shared links read this file alone.
- **The rest by province.** The exact point and what only the record's own panel says come when a reader opens a record, a province or a district, or moves the map close enough for a kilometre to be seen (zoom 9). A record opens on its exact point; subdistricts are counted on exact points.
- **Nothing is dropped.** The file in this repository is whole. Where the site is put together it is divided and proved to make the same register again; a part of another release is never mixed in.

## Names of private persons (release 0.4.18)

75 records of the register of allocations read “โครงการของบุคคลธรรมดา” and one allocator “ไม่เผยแพร่ชื่อบุคคล”, because this page does not show the name of a private person. Their place, their plots and every total are what they were. The rule is `scripts/person_names.py`; `scripts/withheld-names.json` says which fields it reads, the rows a reader found (by id) and the labels that only look like a person's, and `scripts/withhold-names.py` applies it again after a build (`--check` fails when a name came back).
