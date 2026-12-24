export type Stats = {
  town: string | null;
  median: number;
  total: number;
  matched: number;
  psf: number;
  trend: number[];
};
export type Sale = {
  month: string;
  remaining_lease: string;
  block: string;
  street_name: string;
  storey_range: string;
  flat_type: string;
  area: number;
  price: number;
};
export type Results = {
  latest: string;
  earliest: string;
  synced: string;
  from: string;
  to: string;
  all: Stats;
  towns: Stats[];
  recent: Sale[];
};
export const types = [
  "4 ROOM",
  "3 ROOM",
  "5 ROOM",
  "EXECUTIVE",
  "2 ROOM",
  "1 ROOM",
  "MULTI-GENERATION",
];
