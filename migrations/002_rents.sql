CREATE TABLE IF NOT EXISTS rents (
  quarter text NOT NULL CHECK (quarter ~ '^20[0-9]{2}-Q[1-4]$'),
  town text NOT NULL CHECK (btrim(town) <> ''),
  flat_type text NOT NULL CHECK (flat_type IN ('1-RM','2-RM','3-RM','4-RM','5-RM','EXEC')),
  median_rent text NOT NULL CHECK (median_rent IN ('na','-') OR median_rent ~ '^[1-9][0-9]{1,5}$')
);
CREATE INDEX IF NOT EXISTS rents_quarter ON rents (quarter);
CREATE TABLE IF NOT EXISTS rent_snapshot (LIKE snapshot INCLUDING ALL);
