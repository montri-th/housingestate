/**
 * Province → district → subdistrict on Housing Estate (js/sublevel.js, js/record-level.js, js/app.js, js/panel.js#renderDistrict).
 *
 * What is counted are DOL records, each at the point CityMETER production draws (data/record-points.json). The page's own
 * options (createSubLevel) and its own openLevel are read from js/app.js and run here on the published data.
 * tests/fixtures/subdistricts-cut.json holds two districts of the outline files CityMETER · Administrative Area publishes,
 * their rows as published.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as model from '../js/model.js';
import {buildAreaIndex, areaWord} from '../js/areas.js';
import {decodeRecordPoints} from '../js/record-points.js';
import {buildRecordModel, buildSubProfile} from '../js/record-level.js';
import {renderDistrict} from '../js/panel.js';
import {buildBreadcrumb} from '../js/breadcrumb.js';
import {createSubLevel, districtOfCode, provinceOfCode} from '../js/sublevel.js';
import {createCodec, serialize} from '../js/shell/url.js';
import {SUBAREA_BASE, openedBy} from '../js/shell/subareas.js';

const DISTRICTS = ['1047', '1206'], OPEN = ['plots', 'records'];
const read = f => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const cut = read('tests/fixtures/subdistricts-cut.json');
const areaIndex = read('data/area-index.json');
model.setProvinces(areaIndex.provinces);
const index = buildAreaIndex(areaIndex), data = model.decodeDataset(read('data/estates.json'), index), records = model.decodeRecords(read('data/records.json'), data);
decodeRecordPoints(read('data/record-points.json'), records);
const unitOf = id => data.units.find(u => u.id === id);
/** The records of a plot type, as js/app.js#levelRows gives them. */
const rowsOf = type => { const k = model.PLOT_TYPES.findIndex(t => t.id === type); return type ? records.records.filter(r => (r.types?.[k] || 0) > 0) : records.records; };
const names = d => { const a = index.byId.get(d), p = model.provinceByCode(a.province); return {district: {th: `${areaWord(a.province)}${a.name}`, en: a.nameEn}, province: {th: p.th, en: p.en}}; };

function pageLevel({type = '', missing = false, lang = 'th'} = {}) {
  const made = /const subs = createSubLevel\((\{[\s\S]*?\n\})\);/.exec(app)?.[1];
  assert.ok(made, 'the page makes its level in js/app.js');
  const fetchJSON = async url => { const code = url.replace(SUBAREA_BASE, '').replace('.json', ''); if (missing || !cut[code]) throw Object.assign(new Error('not found'), {status: 404}); return cut[code]; };
  const scope = {fetchJSON, outlineJSON: fetchJSON, LANG: lang, DATASET: 'estate', state: {index}, buildRecordModel, values: () => ({type}), hasPoint: model.hasPoint, onOutlines() {}, partial() {}, console: {warn() {}}};
  return createSubLevel(new Function(...Object.keys(scope), `return (${made});`)(...Object.values(scope)));
}
const world = async options => { const subs = pageLevel(options); for (const d of DISTRICTS) await subs.ensure(d); return subs; };

test('the subdistricts and the records without one are the figure of the district, by plots, by records and by plot type', async () => {
  for (const type of ['', model.PLOT_TYPES[0].id, model.PLOT_TYPES[1].id]) {
    const subs = await world({type}), units = model.filterUnits(data.units, {type});
    for (const metric of OPEN) for (const d of DISTRICTS) {
      const level = subs.open(d, rowsOf(type), metric), page = units.find(u => u.id === d), at = level.areas.map(a => level.get(a.id));
      assert.equal(level.total, page ? model.unitValue(page, metric) : 0, `${metric} ${d} ${type}: the figure the page shows`);
      assert.equal(at.reduce((n, a) => n + a.value, 0) + level.lost.value, level.total);
      assert.equal(at.reduce((n, a) => n + a.count, 0) + level.lost.count, page?.records || 0);
      for (const a of at) { if (a.state === 'zero') assert.equal(level.lost.count, 0); assert.equal(Boolean(a.fill), a.state === 'measured' || a.state === 'zero'); }
    }
  }
});

test('an open subdistrict adds up like its district, by plot type, projects and records too', async () => {
  const subs = await world();
  for (const d of DISTRICTS) {
    const level = subs.open(d, rowsOf(''), 'plots'), of = records.byDistrict.get(d), sites = data.sites.filter(s => s.district === d);
    const profiles = level.areas.map(a => buildSubProfile(level, a.id, {all: of.filter(r => subs.placeOf(r).code === a.id), sites: sites.filter(s => subs.placeOf(s).code === a.id)}));
    const lost = of.filter(r => !subs.placeOf(r).code), u = unitOf(d);
    assert.equal(profiles.reduce((n, p) => n + p.unit.plots, 0) + lost.reduce((n, r) => n + (r.plots || 0), 0), u.plots);
    for (let i = 0; i < u.types.length; i++) assert.equal(profiles.reduce((n, p) => n + p.unit.types[i], 0) + lost.reduce((n, r) => n + (r.types?.[i] || 0), 0), u.types[i], `plot type ${i}`);
    assert.ok(profiles.reduce((n, p) => n + p.sites.length, 0) <= sites.length);
    const top = [...profiles].sort((a, b) => b.unit.plots - a.unit.plots)[0], n = names(d), word = subs.word(level);
    const html = renderDistrict({...top, sub: {...subs.view(level, top.unit.id, {names: n}), word}}, {meta: data.meta, unit: model.unitWords('plots'), index});
    assert.ok(html.includes(`<h2>${word}${top.unit.name}</h2>`));
    assert.ok(html.includes(`data-action="select-area" data-id="${d}">${n.district.th}</button>`));
    assert.ok(html.includes(`${word}${top.unit.name} · ${n.district.th} · ${n.province.th}`), 'the boundary names all three levels');
    assert.ok(html.includes(`/S/${top.unit.id}`));
    assert.doesNotMatch(html, /undefined|NaN|ในจังหวัด/);
  }
});

test('the list names every subdistrict once and draws no figure per area', async () => {
  for (const lang of ['th', 'en']) {
    const subs = await world({lang});
    for (const metric of OPEN) for (const d of DISTRICTS) {
      const level = subs.open(d, rowsOf(''), metric), html = subs.listHtml(level, {names: names(d)});
      for (const a of level.areas) assert.equal(html.split(`data-id="${a.id}"`).length - 1, 1);
      assert.equal(/ไม่ระบุ(แขวง|ตำบล)|Subdistrict not known/.test(html), level.lost.count > 0);
      assert.doesNotMatch(html, /ตร\.กม\.|km²|undefined|NaN|null/);
      if (lang === 'en') assert.doesNotMatch(html.replace(/<(\w+)[^>]* lang="th"[^>]*>[^<]*<\/\1>/g, ''), /[ก-๙]/);
    }
  }
});

test('an address with a subdistrict opens it; one with a code no outline holds, or without the outlines, opens its district', async () => {
  const levels = /levels: (\[[^\]]*\]), place: (\{[^}]*\})/.exec(app);
  const codec = createCodec({dataset: 'x', levels: new Function(`return ${levels[1]}`)(), place: new Function(`return ${levels[2]}`)(), provinceOf: (code, kind) => (kind === 'S' ? provinceOfCode(code) : index.byId.get(code)?.province || '')});
  const text = /\nfunction openLevel\(\) \{[\s\S]*?\n\}\n/.exec(app)?.[0], at = /\nconst openDistrict = [^\n]*\n/.exec(app)?.[0];
  assert.ok(text && at, 'openLevel and openDistrict stand in js/app.js');
  const run = (state, subs) => new Function('state', 'subs', 'districtOfCode', 'levelRows', `${at}${text} openLevel(); return state;`)(state, subs, districtOfCode, () => rowsOf(''));
  const subs = await world(), away = await world({missing: true});
  for (const d of DISTRICTS) {
    const province = provinceOfCode(d), code = subs.open(d, rowsOf(''), 'plots').areas[0].id, make = (id, more = {}) => ({panel: {mode: 'sub', id}, metric: 'plots', points: {}, failed: {}, subLevel: null, ...more});
    assert.equal(codec.decode(`?d=x&at=${province}/S/${code}`).own.get('sub'), code);
    assert.equal(serialize(codec.encode(new URLSearchParams({sub: code}))), `d=x&at=${province}/S/${code}`);
    const open = make(code), unknown = make(`${d}99`), none = make(code), failed = make(code, {points: null, failed: {points: true}}), waiting = make(code, {points: null});
    assert.equal(run(open, subs).fell, undefined); assert.deepEqual([open.panel.id, open.subLevel.district], [code, d]);
    assert.equal(run(unknown, subs).fell, true); assert.deepEqual(unknown.panel, {mode: 'unit', id: d});
    run(waiting, subs); assert.deepEqual([waiting.panel.mode, waiting.subLevel], ['sub', null], 'it waits for the points of the records');
    run(failed, subs); assert.deepEqual(failed.panel, {mode: 'unit', id: d});
    away.open(d, null, 'plots'); await new Promise(resolve => setTimeout(resolve, 0)); run(none, away); assert.deepEqual(none.panel, {mode: 'unit', id: d});
    assert.deepEqual(openedBy({province, kind: 'S', code: `${d}99`}, subs.store), {province, district: d, sub: ''});
    const crumbs = buildBreadcrumb({area: index.byId.get(d), sub: subs.crumb(code)});
    assert.deepEqual(crumbs.map(c => c.level), ['country', 'province', 'area', 'sub']);
    assert.match(crumbs.at(-1).label, province === 'BKK' ? /^แขวง/ : /^ตำบล/);
  }
  assert.match(app, /^ {2}'subareas': \[/m, 'the page has words for the part that is missing');
});
