/**
 * Housing Estate · over time (time-series plan TS-24), read with the shared trend module (citymeter-shell,
 * js/shell/trend.js) the way every demo reads a series. Two readings, each of its own grain and never mixed with the
 * records' measure (AGENTS.md: two grains):
 *   launches    the projects of the developers' catalogues by the year the research team found them launched (`site.launch`,
 *               134 of 1,538; series kind S5, events): a mark is a year with at least one launch, the counts are in the
 *               table, the projects are listed under it. The research team checked launches from 18 Nov 2023 to 18 Nov
 *               2026 (`meta.window`), and the line under the chart names that window. The years before the window are
 *               a segment of their own — projects launched then and still in a developer's catalogue when it was read —
 *               so the chart draws the break and says the two definitions, which is how the plan's “the years before
 *               are not complete” is said without a caveat on screen (AGENTS.md). Built here from the projects the page
 *               holds; no file, no production call. No direction word: launches by year do not say that the estate
 *               market grew (the plan's rule).
 *   population  people in the register by month, Administrative Area's shared file of the province (owner decision OD-T7):
 *               `../administrativearea/data/trend/population-pack/<CODE>.json`, relative to the page: the measure
 *               `population` of the province's pack (five measures, citymeter-shell 0.7.4).
 * Shown on the country and province overview and on a district; the view's one provenance line names the sources.
 */
import {summaryText, chartHtml, badgeHtml, tableHtml, chipsHtml, chipsOf, direction, dateLabel, periodLabel, isMeasured, trendFromPack, TREND_SCHEMA} from './shell/trend.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/** Where Administrative Area publishes the population files, relative to this page as every data fetch is. */
export const CONTEXT_BASE = '../administrativearea/data/trend/population-pack/';
export const POPULATION_ID = 'population';
export const contextFile = at => `${CONTEXT_BASE}${!at || at === 'TH' ? 'TH' : String(at).split('/')[0]}.json`;
/**
 * The pack of a place holds five population measures (citymeter-trend-pack/1, time-series plan OD-T33 ข, citymeter-shell
 * 0.7.4); this view takes its measure out of it.
 */
export const contextDoc = json => trendFromPack(json, POPULATION_ID);

/** The trend address of a place: TH for the country, the province code, or a district `BKK/D/1012`. */
export function trendAt({province = '', area = null} = {}) {
  if (area?.id && area.province) return `${area.province}/D/${area.id}`;
  return province || 'TH';
}

export const validTrend = (doc, id) => doc?.schema === TREND_SCHEMA && doc.measure?.id === id && doc.areas && typeof doc.areas === 'object';

/** The places a project counts in: the country, its province and its district. */
const placesOf = s => ['TH', s.province, s.province && s.district ? `${s.province}/D/${s.district}` : ''].filter(Boolean);

/**
 * The launch reading of every place and the projects behind it: {doc, projects: Map(at → [{name, launch}])}. `window` is
 * the research team's check window ({from, to}, ISO dates); `checkedOn` the day the catalogues were read.
 */
export function launchDocs(sites, {window = null, checkedOn = ''} = {}) {
  const byYear = new Map(), projects = new Map();
  let first = Infinity, last = -Infinity;
  for (const s of sites || []) {
    const y = /^(\d{4})/.exec(s.launch || '')?.[1];
    if (!y) continue;
    first = Math.min(first, Number(y)); last = Math.max(last, Number(y));
    for (const at of placesOf(s)) {
      if (!byYear.has(at)) byYear.set(at, new Map());
      byYear.get(at).set(y, (byYear.get(at).get(y) || 0) + 1);
      if (!projects.has(at)) projects.set(at, []);
      projects.get(at).push({name: s.name, launch: s.launch, id: s.id});
    }
  }
  const doc = {
    schema: TREND_SCHEMA,
    measure: {id: 'estate-launches', th: 'โครงการเปิดตัว', en: 'Projects launched', unit: 'โครงการ', unitEn: 'projects', denominator: null, kind: 'S5', additive: true, stock: false},
    source: {name: 'CityMETER Housing Estate · บัญชีโครงการของผู้พัฒนา (ทีมวิจัยตรวจ)', url: '', file: 'data/estates.json', retrievedAt: checkedOn, sha256: null, release: ''},
    time: {mode: 'YEAR', grain: 'year', start: String(Number.isFinite(first) ? first : ''), end: String(Number.isFinite(last) ? last : ''), preliminaryFrom: null, calendar: 'gregorian'},
    boundary: {level: 'D', version: 'CityMETER production base', crosswalk: ''},
    segments: segmentsFor(first, last, window),
    areas: {},
    display: {chart: 'events', transform: 'none', scale: 'landometer-series-10-v8', question: 'โครงการในพื้นที่นี้เปิดตัวปีไหน', questionEn: 'In which years were the projects here launched', table: true},
    direction: {rule: 'none', flatPct: 2},
    notes: [],
    window,
  };
  if (!Number.isFinite(first)) return {doc, projects};
  for (const [at, years] of byYear) {
    doc.areas[at] = [];
    for (let y = first; y <= last; y++) {
      const n = years.get(String(y)) || 0;
      doc.areas[at].push([String(y), n, n ? 'measured' : 'measured_zero']);
    }
  }
  for (const list of projects.values()) list.sort((a, b) => b.launch.localeCompare(a.launch) || a.name.localeCompare(b.name, 'th'));
  return {doc, projects};
}

/** The window's first whole year: the year of its start, or the next one when the window starts after 1 January. */
const windowYear = win => (win?.from ? Number(win.from.slice(0, 4)) + (win.from.endsWith('-01-01') ? 0 : 1) : null);

/** Before the window and in it, each with its definition; one segment when every launch year is on one side. */
function segmentsFor(first, last, win) {
  const y = windowYear(win);
  const be = n => n + 543;
  const inWindow = {id: 'window', definition: `โครงการที่เปิดตัวปี ${be(Math.max(first, y ?? first))}–${be(last)} ในช่วงตรวจของทีมวิจัย`, definitionEn: `projects launched ${Math.max(first, y ?? first)}–${last}, within the research team's check window`};
  const before = {id: 'before', definition: 'โครงการที่เปิดตัวก่อนช่วงตรวจและยังอยู่ในบัญชีของผู้พัฒนาตอนตรวจ', definitionEn: 'projects launched before the check window and still in a developer’s catalogue when it was read'};
  if (!Number.isFinite(first)) return [{...inWindow, from: '', to: ''}];
  if (!y || first >= y) return [{...inWindow, from: String(first), to: String(last)}];
  if (last < y) return [{...before, from: String(first), to: String(last)}];
  return [{...before, from: String(first), to: String(y - 1)}, {...inWindow, from: String(y), to: String(last)}];
}

const total = (doc, at) => (doc?.areas?.[at] || []).reduce((s, p) => s + (isMeasured(p[2]) ? p[1] : 0), 0);

/** The window line: the research team's check window, as dates. */
export function windowText(win, {lang = 'th'} = {}) {
  if (!win?.from || !win?.to) return '';
  return lang === 'en' ? `Launches checked ${dateLabel(win.from, lang)} – ${dateLabel(win.to, lang)}` : `ช่วงตรวจการเปิดตัว ${dateLabel(win.from, lang)} – ${dateLabel(win.to, lang)}`;
}

/** The launches of one place: the module's pieces, the window line, the projects (at most `limit`). Empty without one. */
export function launchBlock(launch, at, {t = '', nameOf = a => a, lang = 'th', limit = 12} = {}) {
  const doc = launch?.doc;
  const n = total(doc, at);
  if (!n) return '';
  const e = lang === 'en';
  const list = launch.projects.get(at) || [];
  const shown = list.slice(0, limit);
  const more = list.length - shown.length;
  const items = shown.map(p => `<li><span>${esc(p.name)}</span> <small class="data-number">${esc(periodLabel(p.launch, lang))}</small></li>`).join('');
  const win = windowText(doc.window, {lang});
  return `<div class="trend" data-schema="${TREND_SCHEMA}" data-measure="${esc(doc.measure.id)}" data-scale="${esc(doc.display.scale)}">`
    + `<p class="trend-question">${esc(e ? doc.display.questionEn : doc.display.question)}</p>`
    + `<p class="trend-summary">${esc(e ? `${nameOf(at, lang)} · ${n.toLocaleString('en-GB')} projects with a launch year` : `${nameOf(at, lang)} · โครงการที่พบปีเปิดตัว ${n.toLocaleString('th-TH')} โครงการ`)}</p>`
    + chartHtml(doc, at, {chip: 'all', lang, nameOf, t})
    + (win ? `<p class="hint trend-window">${esc(win)}</p>` : '')
    + `<details class="trend-table-fold"><summary>${e ? 'Show as a table' : 'ดูเป็นตาราง'}</summary>${tableHtml(doc, at, {chip: 'all', lang, nameOf})}</details>`
    + `<details class="trend-projects"><summary>${esc(e ? `Projects (${list.length})` : `รายชื่อโครงการ (${list.length})`)}</summary><ul class="trend-project-list">${items}</ul>${more > 0 ? `<p class="hint">${esc(e ? `and ${more} more in the table of projects` : `และอีก ${more} โครงการในตารางโครงการ`)}</p>` : ''}</details>`
    + '</div>';
}

/** People in the register by month, with the module's pieces; empty without a measured month for the place. */
export function populationBlock(doc, at, {chip = '', t = '', nameOf = a => a, lang = 'th'} = {}) {
  if (!validTrend(doc, POPULATION_ID) || !(doc.areas[at] || []).some(p => isMeasured(p[2]))) return '';
  const e = lang === 'en';
  const ids = chipsOf(doc, at);
  const c = chip && ids.includes(chip) ? chip : ids.includes('10y') ? '10y' : 'all';
  const question = e ? doc.display?.questionEn : doc.display?.question;
  return `<div class="trend" data-schema="${TREND_SCHEMA}" data-measure="${esc(doc.measure.id)}" data-scale="${esc(doc.display?.scale || 'landometer-series-10-v8')}">`
    + (question ? `<p class="trend-question">${esc(question)}</p>` : '')
    + `<p class="trend-summary">${esc(summaryText(doc, at, {chip: c, lang, nameOf}))}</p>`
    + chartHtml(doc, at, {chip: c, lang, nameOf, t})
    + badgeHtml(direction(doc, at, {chip: c}), {lang})
    + `<details class="trend-table-fold"><summary>${e ? 'Show as a table' : 'ดูเป็นตาราง'}</summary>${tableHtml(doc, at, {chip: c, lang, nameOf})}</details>`
    + chipsHtml(doc, at, {chip: c, lang})
    + '</div>';
}

/** The sources the section adds to the view's provenance line, in the page's language. */
export function trendSources({launch = false, population = null} = {}, lang = 'th') {
  const e = lang === 'en', out = [];
  if (launch) out.push(e ? 'launch years from the developers’ catalogues' : 'ปีเปิดตัวจากบัญชีโครงการ');
  if (population) out.push(e ? `people by month: civil register (CityMETER production) via CityMETER Administrative Area, read ${dateLabel(population.source.retrievedAt, lang)}` : `คนรายเดือน: ทะเบียนราษฎร (CityMETER production) ผ่าน CityMETER Administrative Area อ่าน ${dateLabel(population.source.retrievedAt, lang)}`);
  return out.join(' · ');
}
