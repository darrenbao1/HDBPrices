CREATE TABLE IF NOT EXISTS sales (
  month text NOT NULL CHECK (month ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  town text NOT NULL CHECK (btrim(town) <> ''),
  flat_type text NOT NULL CHECK (btrim(flat_type) <> ''),
  block text NOT NULL CHECK (btrim(block) <> ''),
  street_name text NOT NULL CHECK (btrim(street_name) <> ''),
  storey_range text NOT NULL CHECK (btrim(storey_range) <> ''),
  floor_area_sqm numeric NOT NULL CHECK (floor_area_sqm > 0 AND floor_area_sqm < 10000),
  flat_model text NOT NULL CHECK (btrim(flat_model) <> ''),
  lease_commence_date integer NOT NULL CHECK (lease_commence_date BETWEEN 1900 AND 2099),
  remaining_lease text NOT NULL CHECK (btrim(remaining_lease) <> ''),
  resale_price numeric NOT NULL CHECK (resale_price > 0 AND resale_price < 100000000)
);
CREATE INDEX IF NOT EXISTS sales_type_month ON sales (flat_type, month);
CREATE INDEX IF NOT EXISTS sales_town_month ON sales (town, month DESC);

CREATE TABLE IF NOT EXISTS snapshot (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  source_updated timestamptz NOT NULL,
  latest text NOT NULL,
  earliest text NOT NULL,
  total integer NOT NULL CHECK (total > 0),
  synced timestamptz NOT NULL DEFAULT clock_timestamp()
);
