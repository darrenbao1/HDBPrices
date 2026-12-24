// One-time catalog generation. Runtime search and Docker builds need no network key.
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { centres, nameOf } from "../src/towns.ts";
const sources = {
  areas: "d_2cc750190544007400b2cfd5d7f53209",
  zones: "d_8594ae9ff96d0c708bc2af633048edfb",
  mrt: "d_b39d3a0871985372d7e1637193335da5",
  markets: "d_4a086da0a5553be1d89383cd90d07ecd",
};

async function features(key) {
  if (process.argv[2])
    return JSON.parse(
      await readFile(process.argv[2] + "/" + key + ".json", "utf8"),
    ).features;
  const url =
    "https://api-open.data.gov.sg/v1/public/api/datasets/" +
    sources[key] +
    "/poll-download";
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url);
    if (r.status === 429) {
      await wait(15000 * (i + 1));
      continue;
    }
    const link = (await r.json()).data?.url;
    if (!link) throw Error("No download for " + key);
    return (await (await fetch(link)).json()).features;
  }
  throw Error("Rate limited");
}

// Pick a point inside the largest component, even for curved or split areas.
function interior(geometry) {
  const parts =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  function area([ring]) {
    return Math.abs(
      ring
        .slice(1)
        .reduce((s, [x, y], i) => s + x * ring[i][1] - y * ring[i][0], 0),
    );
  }
  const rings = parts.sort((a, b) => area(b) - area(a))[0];
  const ys = rings[0].map((p) => p[1]);
  const low = Math.min(...ys),
    height = Math.max(...ys) - low;
  let best = 0,
    position;
  for (let j = 1; j <= 9; j++) {
    const y = low + (height * j) / 10;
    const xs = [];
    for (const ring of rings) {
      for (let i = 1; i < ring.length; i++) {
        const [x1, y1] = ring[i - 1],
          [x2, y2] = ring[i];
        if (y1 > y !== y2 > y) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i += 2) {
      const score = (xs[i] - xs[i - 1]) * (1 - Math.abs(j - 5) / 8);
      if (score > best) {
        best = score;
        position = [(xs[i] + xs[i - 1]) / 2, y];
      }
    }
  }
  return position;
}

const places = [];
function add(name, category, [lng, lat], zoom) {
  if (!(lat >= 1.14 && lat <= 1.493 && lng >= 103.49 && lng <= 104.2))
    throw Error(name);
  places.push({
    name,
    category,
    lat: +lat.toFixed(6),
    lng: +lng.toFixed(6),
    zoom,
  });
}
for (const [town, [lat, lng]] of Object.entries(centres))
  add(nameOf(town), "HDB town", [lng, lat], 14);
for (const key of ["areas", "zones"]) {
  for (const { properties: p, geometry } of await features(key)) {
    const name = nameOf(p.SUBZONE_N ?? p.PLN_AREA_N)
      .replaceAll("'S ", "'s ")
      .replace("S'Pore", "Singapore");
    if (places.some((x) => x.name === name) || name === "Tiong Bahru Station")
      continue;
    add(
      name,
      p.SUBZONE_N ? "Neighbourhood · " + nameOf(p.PLN_AREA_N) : "Planning area",
      interior(geometry),
      p.SUBZONE_N ? 15 : 14,
    );
  }
}
const codes = {
  CC9: "PAYA LEBAR",
  DT4: "HUME",
  DT18: "TELOK AYER",
  NE18: "PUNGGOL COAST",
  CC30: "KEPPEL",
  CC31: "CANTONMENT",
  CC32: "PRINCE EDWARD ROAD",
  TE30: "BEDOK SOUTH",
  "DT37 / TE31": "SUNGEI BEDOK",
  DT36: "XILIN",
};
const stations = new Map();
for (const { properties: p, geometry } of await features("mrt")) {
  const key = p.STATION_NA;
  const label = codes[key] ? codes[key] + " MRT STATION" : key;
  if (!stations.has(label)) stations.set(label, []);
  stations.get(label).push(geometry.coordinates);
}
for (const [label, points] of stations) {
  const avg = (i) => points.reduce((s, p) => s + p[i], 0) / points.length;
  const line = label.includes(" LRT ") ? "LRT" : "MRT";
  const name = nameOf(label.split(" " + line + " ")[0]) + " " + line;
  add(name, line + " station", [avg(0), avg(1)], 16);
}
for (const { properties: p, geometry } of await features("markets")) {
  add(
    p.NAME,
    "Hawker centre · " + p.ADDRESSPOSTALCODE,
    geometry.coordinates,
    16,
  );
}
// Familiar local names outside the source categories. Approximate map targets.
add("Tiong Bahru Plaza", "Shopping mall", [103.8272, 1.2865], 16);
add("Joo Chiat", "Neighbourhood", [103.902, 1.31], 15);
add("Marina Bay Sands", "Landmark", [103.86, 1.284], 16);
if (places.length < 600) throw Error("Incomplete place catalog");
places.sort((a, b) => a.name.localeCompare(b.name, "en"));
console.log(
  places.length,
  places.filter((x) => x.name.includes("Tiong Bahru")),
);
await writeFile(
  new URL("../src/places.json", import.meta.url),
  "[\n" + places.map((x) => JSON.stringify(x)).join(",\n") + "\n]\n",
);
