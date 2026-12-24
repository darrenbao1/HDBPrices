type Point = { lat: number; lng: number };
export function distance(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((a.lng - b.lng) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const psf = (price: number, area: number) => (price * 0.09290304) / area;
export function qualifies(
  s: { price: number; area: number; remaining_lease: string },
  cap: string,
  years: string,
) {
  return (
    (!cap || psf(s.price, s.area) < Number(cap)) &&
    (!years || parseInt(s.remaining_lease, 10) >= Number(years))
  );
}
