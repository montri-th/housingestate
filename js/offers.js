/**
 * What the houses for sale in the estate on screen ask. CityMETER · House for Sale publishes one small file of its own figures per
 * estate of this register (its data/pair.json: listings, the median and the lowest amount of a whole house; an estate licensed in
 * parts is one estate). This page reads it when an estate or a project opens, never before; a site that does not hold the file has
 * no section. An amount is what a seller asks, not a price paid, and the register of land allocation says nothing about it.
 */
export const OFFERS_PATH = '../housesale/';
const FILE = 'data/pair.json';

/** The file as the page reads it: {readOn, byId: Map(record id → {estate, n, ask, low})}, or null for a file of another shape. */
export function decodeOffers(json) {
  const columns = [json?.parts, json?.n, json?.ask, json?.low];
  if (json?.meta?.offer !== 'sale' || !Array.isArray(json.id) || columns.some(x => !Array.isArray(x) || x.length !== json.id.length)) return null;
  const byId = new Map();
  json.id.forEach((estate, i) => { for (const id of [estate, ...json.parts[i]]) byId.set(id, {estate, n: json.n[i], ask: json.ask[i], low: json.low[i]}); });
  return {readOn: json.meta.readOn || '', byId};
}
let asked = null;
/** The file, asked for once: a promise of it, or of null where the site does not hold it. */
export const loadOffers = ({fetcher = globalThis.fetch, base = globalThis.document?.baseURI} = {}) => (asked ||= Promise.resolve()
  .then(() => fetcher(new URL(OFFERS_PATH + FILE, base).href)).then(r => (r.ok ? r.json() : null)).then(decodeOffers).catch(() => null));

/** What the listings ask in the first of these records that has any: {estate, n, ask, low, readOn}, or null. */
export function offerOf(file, ids) {
  for (const id of ids) { const o = file?.byId.get(id); if (o?.n) return {...o, readOn: file.readOn}; }
  return null;
}
