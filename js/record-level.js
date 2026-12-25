/**
 * Housing Estate · the reading of a subdistrict (js/sublevel.js): the allocated plots, or the records, of the DOL records
 * whose production point stands there (data/record-points.json). Pure.
 *
 * A subdistrict is read as a district row of data/estates.json is: its records, their plots and both by plot type. A
 * record whose total is held (data/records.json `held`) counts as a record and adds no plots, as in its district.
 */
import {recordValue, recordOrder, siteOrder, typeMixOf, metricOf, PLOT_TYPES} from './model.js';
import {buildMetricRamp, classify} from './scales.js';

/** The page's colour model over the subdistricts of a district, in the shape js/sublevel.js reads: {areas: [{id, value, count, state, fill}], ramp …}. */
export function buildRecordModel(rows, index, {metric = 'plots', type = ''} = {}) {
  const by = new Map(index.areas.map(a => [a.id, {count: 0, value: 0, known: 0}]));
  for (const r of rows) {
    const x = by.get(r.area);
    if (!x) continue;
    x.count++;
    x.value += recordValue(r, metric, type);
    if (Number.isFinite(r.plots)) x.known++;
  }
  const unit = metricOf(metric).one, ramp = buildMetricRamp([...by.values()].map(x => x.value), {metric, unit});
  const areas = index.areas.map(a => {
    const x = by.get(a.id), c = metric === 'plots' && x.count > 0 && !x.known ? classify(null, ramp, 'no_data') : classify(x.value, ramp);
    return {id: a.id, name: a.name, nameEn: a.nameEn, province: a.province, value: x.value, count: x.count, state: c.state, fill: c.fill, label: a.label, bbox: a.bbox};
  });
  return {metric, unit, areas, byId: new Map(areas.map(a => [a.id, a])), ramp, zeroCount: areas.filter(a => a.state === 'measured_zero').length, noDataCount: areas.filter(a => a.state === 'no_data').length};
}

/** A subdistrict as the page's district row: {id, name, nameEn, province, records, plots, types, typeRecords}. `rows`: its records, whatever the plot type on view. */
export function subdistrictUnit(area, rows) {
  const types = PLOT_TYPES.map((t, i) => rows.reduce((n, r) => n + (r.types?.[i] || 0), 0));
  return {id: area.id, kind: 'unit', name: area.name, nameEn: area.nameEn || '', province: area.province, records: rows.length, plots: rows.reduce((n, r) => n + (r.plots || 0), 0),
    types, typeRecords: PLOT_TYPES.map((t, i) => rows.reduce((n, r) => n + ((r.types?.[i] || 0) > 0 ? 1 : 0), 0)), count: 1, series: 0, base: null};
}

/** What the page's district panel reads of a subdistrict (js/panel.js#renderDistrict): `all` the records of the district that stand in it, `sites` the projects whose pin does. */
export function buildSubProfile(level, code, {all, sites = [], metric = 'plots'}) {
  const unit = subdistrictUnit(level.index.byId.get(code), all), x = level.get(code), held = level.areas.map(a => level.get(a.id)).filter(a => a.value > 0);
  return {unit, metric, types: typeMixOf([unit], PLOT_TYPES, metric), rank: x.value > 0 ? {rank: held.filter(a => a.value > x.value).length + 1, of: held.length} : null,
    share: {value: x.value, total: level.total}, sites: [...sites].sort(siteOrder), records: [...all].sort(recordOrder), recordsLoaded: true};
}
