import fs from "node:fs";
import { nameOf } from "../src/towns.ts";
// MOE directory, OneMap postal crosswalk, and NParks Parks (see README).
const [schools, addresses, parks] = process.argv
  .slice(2)
  .map((path) => JSON.parse(fs.readFileSync(path)));
const byPost = new Map(addresses.map((a) => [a.POSTAL, a]));
const items = [];
function add(name, category, lat, lng) {
  if (!(lat > 1.14 && lat < 1.49 && lng > 103.49 && lng < 104.2))
    throw Error(name);
  items.push({
    name: nameOf(name.trim()).replace(/'S\b/g, "'s").replace(/Chij/g, "CHIJ"),
    category,
    lat: +Number(lat).toFixed(6),
    lng: +Number(lng).toFixed(6),
    zoom: 16,
  });
}
for (const school of schools) {
  const a = byPost.get(school.postal_code.padStart(6, "0"));
  if (a)
    add(
      school.school_name,
      "School · " + nameOf(school.mainlevel_code),
      a.LATITUDE,
      a.LONGITUDE,
    );
  else console.warn("No matching postcode", school.school_name);
}
for (const p of parks.features)
  add(
    p.properties.NAME,
    "Park",
    p.geometry.coordinates[1],
    p.geometry.coordinates[0],
  );
fs.writeFileSync(
  "src/amenities.json",
  "[\n" + items.map((x) => JSON.stringify(x)).join(",\n") + "\n]\n",
);
