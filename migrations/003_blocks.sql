CREATE TABLE IF NOT EXISTS blocks (
 postal text PRIMARY KEY CHECK (postal ~ '^[0-9]{6}$'),
 block text NOT NULL, street_name text NOT NULL,
 lat double precision NOT NULL CHECK (lat BETWEEN 1.14 AND 1.49),
 lng double precision NOT NULL CHECK (lng BETWEEN 103.5 AND 104.2),
 UNIQUE (block,street_name)
);
CREATE INDEX IF NOT EXISTS sales_address ON sales(block,street_name,month);
