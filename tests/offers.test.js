/**
 * The houses for sale in an estate, on its page (js/offers.js): how many listings, what they ask and the way to them, from the small
 * file of CityMETER · House for Sale; nothing where the site holds no file or the estate no listing. An amount is said as what the
 * listings ask, never as a price paid.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {load} from './helpers.js';
import {OFFERS_PATH, decodeOffers, loadOffers, offerOf} from '../js/offers.js';
import {renderRecord, renderSite} from '../js/panel.js';
import {buildRecordProfile, buildSiteDetail} from '../js/profile-model.js';

const ID = '827043355753058304', PART = '827042977514917888';
const FILE = {meta: {dataset: 'CityMETER House for Sale', part: 'pair', offer: 'sale', readOn: '2026-12-30'}, id: [ID, 'x'], parts: [[PART], []], n: [23, 1], ask: [1990000, 900000], low: [1340000, 900000]};
const textOf = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

test('the file is read by estate, and every part an estate was licensed in leads to the same listings; another shape is no file', () => {
  const file = decodeOffers(FILE);
  assert.deepEqual(offerOf(file, [ID]), {estate: ID, n: 23, ask: 1990000, low: 1340000, readOn: '2026-12-30'});
  assert.equal(offerOf(file, [PART]).estate, ID);
  assert.equal(offerOf(file, ['nowhere', 'x']).ask, 900000, 'the first record that has any');
  assert.deepEqual([offerOf(file, ['nowhere']), offerOf(file, []), offerOf(null, [ID])], [null, null, null]);
  for (const bad of [null, {}, {...FILE, n: [1]}, {...FILE, parts: undefined}, {...FILE, meta: {offer: 'rent'}}]) assert.equal(decodeOffers(bad), null);
});

test('the file is asked for once, beside this page; a site without it shows no section', async () => {
  const asked = [], fetcher = async url => { asked.push(url); return {ok: false, status: 404}; };
  assert.equal(await loadOffers({fetcher, base: 'https://example.org/housingestate/?e=record:x'}), null);
  await loadOffers({fetcher, base: 'https://example.org/housingestate/'});
  assert.deepEqual(asked, ['https://example.org/housesale/data/pair.json']);
});

test('an estate and a project paired with it say what the listings ask, and that no price was agreed', () => {
  const {data, records, index, portfolio} = load(), all = records.records || records, r = all.find(x => x.id === ID), offer = offerOf(decodeOffers(FILE), [ID]);
  const ctx = more => ({meta: data.meta, index, ...more}), view = more => renderRecord(buildRecordProfile(r, {data, atPoint: [], pointsMeta: null, extent: null}), ctx(more));
  const th = view({offer}), en = view({offer, lang: 'en'}), t = textOf(th);
  for (const x of ['หมู่บ้านนี้มีประกาศขาย 23 ประกาศ', 'ขอค่ากลาง 1.99 ล้านบาท ต่อหลัง · ต่ำสุด 1.34 ล้านบาท', 'ราคาที่ขอในประกาศ ไม่ใช่ราคาที่ซื้อขายจริง · อ่าน 30 ธ.ค. 2569', 'ดู 23 ประกาศขาย']) assert.ok(t.includes(x), x);
  for (const x of ['Houses for sale in this estate 23 listings', 'They ask a median of 1.99 million baht a house · lowest 1.34 million baht', 'What listings ask, not a price paid · read 2026-12-30', 'See the 23 listings']) assert.ok(textOf(en).includes(x), x);
  assert.ok(th.includes(`href="${OFFERS_PATH}?e=estate:${ID}"`)); assert.ok(en.includes(`href="${OFFERS_PATH}?e=estate:${ID}&amp;lang=en"`));
  assert.doesNotMatch(view({}), /offer-section/, 'no listing, no section');
  const one = textOf(view({offer: offerOf(decodeOffers(FILE), ['x'])}));
  assert.ok(one.includes('หมู่บ้านนี้มีประกาศขาย 1 ประกาศ') && one.includes('ขอ 900,000 บาท') && !one.includes('ค่ากลาง 900,000'), 'one listing is no median');
  const site = all.find(x => x.pairs.length).pairs[0].site;
  assert.match(renderSite(buildSiteDetail(site, {data, portfolio, records, extent: null}), ctx({offer})), /offer-section/);
});

test('the module is on the page with the release’s tag', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), tag = /js\/app\.js\?v=([^"]+)"/.exec(html)[1];
  assert.ok(html.includes(`"./js/offers.js": "./js/offers.js?v=${tag}"`));
});
