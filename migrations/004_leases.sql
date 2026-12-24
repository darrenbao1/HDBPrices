CREATE TABLE IF NOT EXISTS leases (
 rent_approval_date text NOT NULL CHECK(rent_approval_date ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
 town text NOT NULL CHECK(trim(town)<>''),
 block text NOT NULL CHECK(trim(block)<>''),
 street_name text NOT NULL CHECK(trim(street_name)<>''),
 flat_type text NOT NULL CHECK(flat_type IN ('1-ROOM','2-ROOM','3-ROOM','4-ROOM','5-ROOM','EXECUTIVE')),
 monthly_rent integer NOT NULL CHECK(monthly_rent>0)
);
CREATE INDEX IF NOT EXISTS leases_address ON leases(block,street_name,rent_approval_date);
CREATE INDEX IF NOT EXISTS leases_dates ON leases(flat_type,rent_approval_date);
CREATE TABLE IF NOT EXISTS lease_snapshot (LIKE snapshot INCLUDING ALL);
