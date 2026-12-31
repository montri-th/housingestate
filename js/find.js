/**
 * CityMETER · Housing Estate — the names a reader of this page may type (js/shell/finder.js lists them and opens what they name).
 * A project on the map, a developer and its projects, or a land allocation of the register; a brand finds its projects.
 */
import {provinces, setProvinces, decodeDataset, decodeRecords} from './model.js';
import {buildAreaIndex} from './areas.js';

export const SEARCH_KINDS = Object.freeze([{id: 'company', auto: true}, {id: 'brand', auto: true}, {id: 'site'}, {id: 'record'}, {id: 'station', level: 'station'}]);
export const SEARCH_HEADS = Object.freeze([['หมู่บ้าน', 'โครงการ'], 'บ้าน', 'เดอะ', 'the']);
export const SEARCH_HINT = 'ลองชื่อหมู่บ้าน ผู้พัฒนา แบรนด์ สถานี หรือพื้นที่';

export function* searchEntries({data, records, index}) {
  const byCode = new Map(provinces().map(p => [p.code, p])), places = new Map();
  const within = r => { const key = r.area || r.district || r.province || ''; if (!places.has(key)) { const a = index.byId.get(r.area || r.district), p = byCode.get(r.province); places.set(key, [a?.name, a?.nameEn, p?.th, p?.en]); } return places.get(key); };
  for (const s of data.stations) yield {id: s.id, kind: 'station', name: s.name, nameEn: s.nameEn, station: s};
  const brands = new Map();
  for (const c of data.companies) yield {id: c.id, kind: 'company', name: c.name, n: c.items, weight: c.items || 0};
  for (const s of data.sites) if (s.brand) { if (!brands.has(s.brand)) brands.set(s.brand, {n: 0, company: s.company?.name || '', provinces: new Set()}); const b = brands.get(s.brand); b.n++; if (s.province) b.provinces.add(s.province); }
  for (const [name, b] of brands) if (b.n > 1) yield {id: name, kind: 'brand', name, n: b.n, company: b.company, provinces: b.provinces, weight: b.n};
  for (const s of data.sites) yield {id: s.id, kind: 'site', name: s.name, within: within(s), province: s.province || '', area: s.area || '', weight: 1e6 + (s.importance || 0), row: s};
  for (const r of records?.records || []) if (r.name) yield {id: r.id, kind: 'record', name: r.name, within: within(r), province: r.province || '', area: r.area || r.district || '', weight: r.plots || 0, row: r};
}

export function searchNote(entry, {index}) {
  if (entry.kind === 'station') return ['สถานีรถไฟฟ้า', ...(entry.station.lines || [])].join(' · ');
  if (entry.kind === 'company') return ['ผู้พัฒนา', entry.n ? `${entry.n} โครงการ` : ''].filter(Boolean).join(' · ');
  if (entry.kind === 'brand') return ['แบรนด์', entry.company, `${entry.n} โครงการ`].filter(Boolean).join(' · ');
  const r = entry.row;
  return [entry.kind === 'site' ? 'โครงการบนแผนที่' : 'การจัดสรรที่ดินในทะเบียน', index.byId.get(r.area || r.district)?.name, provinces().find(p => p.code === r.province)?.th].filter(Boolean).join(' · ');
}

/** The address a name opens, in the shared grammar (js/shell/url.js). */
export function searchAddress(entry) {
  const id = encodeURIComponent(entry.id);
  return entry.kind === 'company' ? `n=company:${id}` : entry.kind === 'brand' ? `f.search=${id}` : `e=${entry.kind}:${id}`;
}

/** The files the names come from, and how they are read, for the pictures and titles of shared links. */
export const SEARCH_FILES = Object.freeze({estates: 'data/estates.json', records: 'data/records.json', index: 'data/area-index.json'});
export function searchContext(f) { setProvinces(f.index.provinces); const index = buildAreaIndex(f.index), data = decodeDataset(f.estates, index); return {data, index, records: decodeRecords(f.records, data)}; }
