// Approximate HDB town centres [latitude, longitude], for orientation only.
export const centres: Record<string, [number, number]> = {
  "ANG MO KIO": [1.37, 103.848],
  BEDOK: [1.325, 103.931],
  BISHAN: [1.35, 103.848],
  "BUKIT BATOK": [1.349, 103.749],
  "BUKIT MERAH": [1.282, 103.817],
  "BUKIT PANJANG": [1.38, 103.764],
  "BUKIT TIMAH": [1.338, 103.778],
  "CENTRAL AREA": [1.289, 103.846],
  "CHOA CHU KANG": [1.386, 103.744],
  "LIM CHU KANG": [1.424, 103.713],
  CLEMENTI: [1.315, 103.765],
  GEYLANG: [1.318, 103.889],
  HOUGANG: [1.371, 103.893],
  "JURONG EAST": [1.342, 103.737],
  "JURONG WEST": [1.345, 103.703],
  "KALLANG/WHAMPOA": [1.317, 103.862],
  "MARINE PARADE": [1.303, 103.907],
  "PASIR RIS": [1.373, 103.949],
  PUNGGOL: [1.405, 103.905],
  QUEENSTOWN: [1.296, 103.798],
  SEMBAWANG: [1.449, 103.82],
  SENGKANG: [1.391, 103.894],
  SERANGOON: [1.355, 103.873],
  TAMPINES: [1.353, 103.945],
  "TOA PAYOH": [1.334, 103.85],
  WOODLANDS: [1.437, 103.786],
  YISHUN: [1.43, 103.836],
  TENGAH: [1.365, 103.728],
};
export const nameOf = (town: string) =>
  town.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
export const rentTier = (value: number | null) =>
  value === null
    ? "unavailable"
    : value < 3100
      ? "teal"
      : value <= 3600
        ? "blue"
        : "purple";
export const tier = (value: number) =>
  value < 600000 ? "teal" : value < 750000 ? "blue" : "purple";
