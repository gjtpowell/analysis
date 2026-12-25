-- Run in a dedicated test database with PostGIS already enabled.
-- Session-private tables only: no changes to existing application schemas.
CREATE TEMP TABLE survey_input (
    id text PRIMARY KEY,
    easting_m double precision NOT NULL CHECK (easting_m BETWEEN 100000 AND 900000),
    northing_m double precision NOT NULL CHECK (northing_m BETWEEN 0 AND 10000000),
    survey_line text
) ON COMMIT DROP;
\copy survey_input (id,easting_m,northing_m,survey_line) FROM '../georgia_synthetic_100_points.csv' WITH (FORMAT csv, HEADER true)
DO $$
BEGIN
    IF (SELECT COUNT(*) FROM survey_input) <> 100 THEN
        RAISE EXCEPTION 'Expected 100 synthetic input points';
    END IF;
END $$;
