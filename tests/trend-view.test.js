/**
 * Over time (time-series plan TS-24): the projects' launches put together from the catalogues' launch years, and the
 * area's people from Administrative Area's file, and the views that show them.
 *   launches  134 projects with a launch year, once each in the country and in their province and district · the
 *             segments before and within the check window with their definitions · no direction word, no caveat ·
 *             the window named · the projects listed
 *   people    the file of the province, the module's pieces
 *   views     the two sections before the one provenance line on the overview and on a district; the records' measure
 *             untouched; English without Thai
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {load, readJSON} from './helpers.js';
import {renderOverview, renderDistrict, trendSection} from '../js/panel.js';
import {buildOverview, buildDistrictProfile} from '../js/profile-model.js';
import {summarizeInsight} from '../js/area-insight.js';
import {unitWords, provinces, provinceByCode} from '../js/model.js';
import {launchDocs, launchBlock, populationBlock, windowText, trendSources, trendAt, contextDoc, contextFile, validTrend, POPULATION_ID} from '../js/trend-view.js';
import {direction} from '../js/shell/trend.js';

const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const caveat = /ข้อจำกัด|ข้อควรระวัง|โปรดทราบ|อาจไม่|ไม่รับประกัน|ประมาณการ|caveat|ไม่ครบ/i;
const nameOf = (at, lang = 'th') => (at === 'TH' ? (lang === 'en' ? 'Thailand' : 'ประเทศไทย') : at);
const {doc: people} = readJSON('tests/fixtures/population-context-NBI.json');

function launches() {
  const {data} = load();
  return {data, launch: launchDocs(data.sites, {window: data.meta.window, checkedOn: data.meta.readOn})};
}
const sum = (doc, at) => (doc.areas[at] || []).reduce((s, p) => s + p[1], 0);

test('134 projects with a launch year, once each in the country, its province and its district', () => {
  const {data, launch} = launches();
  const withYear = data.sites.filter(s => /^\d{4}/.test(s.launch));
  assert.equal(withYear.length, 134);
  assert.equal(sum(launch.doc, 'TH'), 134, 'the plan: the sum is 134');
  assert.equal(launch.projects.get('TH').length, 134);
  for (const [at, list] of launch.projects) assert.equal(sum(launch.doc, at), list.length, at);
  const provinceSum = [...launch.projects.keys()].filter(at => /^[A-Z]{3}$/.test(at)).reduce((s, at) => s + sum(launch.doc, at), 0);
  assert.equal(provinceSum, withYear.filter(s => s.province).length, 'provinces add up to the projects with a province');
  for (const p of launch.doc.areas.TH) assert.equal(p[2], p[1] ? 'measured' : 'measured_zero');
  assert.equal(launch.doc.measure.kind, 'S5');
  assert.equal(launch.doc.direction.rule, 'none');
  assert.equal(direction(launch.doc, 'TH').state, 'none', 'no direction word');
  assert.deepEqual(data.meta.window, {from: '2023-11-18', to: '2026-11-18'});
  const segs = launch.doc.segments.map(s => [s.id, s.from, s.to]);
  assert.deepEqual(segs, [['before', launch.doc.time.start, '2023'], ['window', '2024', launch.doc.time.end]], 'the window starts in November 2023: its first whole year is 2024');
  assert.match(launch.doc.segments[0].definition, /ก่อนช่วงตรวจ/);
});

test('the launch block: the window named, the projects listed, no caveat and no growth word', () => {
  const {launch} = launches();
  const html = launchBlock(launch, 'TH', {nameOf});
  const t = text(html);
  assert.match(t, /ประเทศไทย · โครงการที่พบปีเปิดตัว 134 โครงการ/);
  assert.match(t, /ช่วงตรวจการเปิดตัว 18 พ\.ย\. 2566 – 18 พ\.ย\. 2569/, 'the plan: the check window is said');
  assert.match(t, /รายชื่อโครงการ \(134\)/);
  assert.match(t, /และอีก 122 โครงการ/);
  assert.doesNotMatch(t, caveat);
  assert.doesNotMatch(t, /ตลาด|เติบโต|โต|เพิ่มขึ้น|ลดลง/, 'never called a growing market');
  assert.doesNotMatch(t, /undefined|NaN/);
  assert.equal(launchBlock(launch, 'NOWHERE', {nameOf}), '');
  assert.equal(windowText(null), '');
  const enHtml = launchBlock(launch, 'TH', {nameOf, lang: 'en'});
  assert.match(text(enHtml), /Launches checked 18 Nov 2023 – 18 Nov 2026/);
  // Project names have no English in the data and stay Thai (AGENTS.md); every other word is English.
  assert.doesNotMatch(text(enHtml.replace(/<li>[\s\S]*?<\/li>/g, '')), /[\u0E00-\u0E7F]/, 'no Thai on the English page but the names');
});

test('the people: the province file, the module’s pieces', () => {
  assert.equal(contextFile('NBI/D/1202'), '../administrativearea/data/trend/population-pack/NBI.json');
  assert.equal(contextFile('TH'), '../administrativearea/data/trend/population-pack/TH.json');
  assert.equal(contextDoc({schema: 'citymeter-trend-pack/1', area: 'NBI', measures: [POPULATION_ID], docs: {[POPULATION_ID]: people}}), people, 'its measure out of the pack (OD-T33 ข)');
  assert.equal(trendAt({area: {id: '1202', province: 'NBI'}}), 'NBI/D/1202');
  assert.ok(validTrend(people, POPULATION_ID));
  const t = text(populationBlock(people, 'NBI/D/1202', {nameOf}));
  assert.match(t, /NBI\/D\/1202 · คนในทะเบียน: เฉลี่ย 12 เดือนล่าสุด/);
  assert.equal(populationBlock(people, 'KKN', {nameOf}), '');
  assert.match(trendSources({launch: true, population: people}), /^ปีเปิดตัวจากบัญชีโครงการ · คนรายเดือน: ทะเบียนราษฎร \(CityMETER production\) ผ่าน CityMETER Administrative Area อ่าน /);
  assert.doesNotMatch(trendSources({launch: true, population: people}, 'en'), /[฀-๿]/);
});

test('the views: two sections before the one provenance line; the records untouched', () => {
  const {data, index, records, portfolio} = load();
  const {launch} = launches();
  const nameOfProvince = code => provinceByCode(code)?.th || code;
  const district = data.units.find(u => u.id === '1202') || data.units.find(u => u.province === 'NBI');
  const at = trendAt({area: district});
  const trend = {launches: launchBlock(launch, at, {nameOf}), people: populationBlock(people, 'NBI/D/1202', {nameOf}), source: trendSources({launch: true, population: people})};
  const ctx = {meta: data.meta, portfolioMeta: portfolio.meta, unit: unitWords('plots'), index, osmDate: '2026-11-10', trend};
  const views = {
    district: renderDistrict(buildDistrictProfile(district, {data, records}), ctx),
    overview: renderOverview({insight: summarizeInsight(data.units, {provinces: provinces(), nameOf: nameOfProvince}),
      overview: buildOverview(data.units, data.sites, {houseTypes: data.types, allUnits: data.units, nameOf: nameOfProvince, stations: data.stations}),
      ctx: {...ctx, trend: {launches: launchBlock(launch, 'TH', {nameOf}), people: '', source: trendSources({launch: true})}}}),
  };
  for (const [name, html] of Object.entries(views)) {
    assert.equal((html.match(/class="hint panel-foot provenance"/g) || []).length, 1, `${name}: one provenance line`);
    assert.match(text(html), /โครงการเปิดตัวตามปี/, name);
    assert.match(text(html), /ปีเปิดตัวจากบัญชีโครงการ/, name);
    assert.ok(html.indexOf('trend-section') < html.indexOf('panel-foot provenance'), name);
    assert.doesNotMatch(text(html), caveat, name);
  }
  assert.match(text(views.district), /บริบทพื้นที่: คนรายเดือน/);
  assert.equal(trendSection({}), '');
});
