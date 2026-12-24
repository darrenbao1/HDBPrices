// Inputs: HDB Existing Building GeoJSON and the residential rows of
// ayaka14732/singapore-hdb-map data/hdb_geocoded.csv exported as JSON.
// Only the block number, postal code and street name are used from that crosswalk.
import fs from "node:fs";
const [buildings, addresses] = process.argv
  .slice(2)
  .map((path) => JSON.parse(fs.readFileSync(path)));
const byPost = new Map(
  buildings.features.map((f) => [f.properties.POSTAL_COD, f]),
);
const streets = new Map(),
  rows = [];
const byStreet = new Map();
for (const a of addresses) {
  const p = byPost.get(a.postal_code)?.properties;
  if (!p || p.BLK_NO !== a.blk_no) continue;
  if (!byStreet.has(p.ST_COD)) byStreet.set(p.ST_COD, new Set());
  byStreet.get(p.ST_COD).add(a.street);
  streets.set(p.POSTAL_COD, a.street);
}
// Address gaps confirmed by block number and the same street code on adjacent blocks.
for (const [post, street] of [
  ["680215", "CHOA CHU KANG CTRL"],
  ["680216", "CHOA CHU KANG CTRL"],
  ["360082", "MACPHERSON LANE"],
]) {
  const names = byStreet.get(byPost.get(post).properties.ST_COD);
  if (names.size !== 1 || !names.has(street)) throw Error("Check " + post);
  streets.set(post, street);
}
for (const [post, street] of streets) {
  const { geometry: g, properties: p } = byPost.get(post);
  const rings =
    g.type === "Polygon"
      ? [g.coordinates[0]]
      : g.coordinates.map((poly) => poly[0]);
  const pts = rings.flat();
  const mid = (i) => {
    const values = pts.map((v) => v[i]);
    return ((Math.min(...values) + Math.max(...values)) / 2).toFixed(6);
  };
  if (!/^\d{6}$/.test(post) || street.includes(",")) throw Error(post);
  rows.push([post, p.BLK_NO, street, mid(1), mid(0)].join(","));
}
if (rows.length < 10000) throw Error("Incomplete block file");
fs.writeFileSync(
  "migrations/blocks.csv",
  "postal,block,street_name,lat,lng\n" + rows.sort().join("\n") + "\n",
);
