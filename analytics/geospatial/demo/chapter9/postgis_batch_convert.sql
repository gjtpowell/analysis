-- Same-datum horizontal demonstration only. Source CRS already established.
CREATE TEMP TABLE survey_source ON COMMIT DROP AS
SELECT id, easting_m, northing_m, survey_line,
       ST_SetSRID(ST_MakePoint(easting_m,northing_m),26916)::geometry(Point,26916) AS geom
FROM survey_input;
CREATE INDEX ON survey_source USING gist(geom);
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM survey_source
        WHERE NOT ST_Covers(
            ST_MakeEnvelope(-84.1,33.8,-84.0,34.0,4269),
            ST_Transform(geom,4269)
        )
    ) THEN
        RAISE EXCEPTION 'Point outside synthetic demo envelope';
    END IF;
END $$;
CREATE TEMP TABLE survey_target ON COMMIT DROP AS
SELECT id, easting_m, northing_m, survey_line,
       ST_Transform(geom,2240)::geometry(Point,2240) AS geom
FROM survey_source;
CREATE INDEX ON survey_target USING gist(geom);
CREATE TEMP VIEW survey_result AS
SELECT id, easting_m, northing_m, survey_line,
       ST_X(geom) AS easting_usft, ST_Y(geom) AS northing_usft,
       ST_Distance(ST_Transform(geom,26916),
                   ST_SetSRID(ST_MakePoint(easting_m,northing_m),26916)) AS roundtrip_m
FROM survey_target;
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM survey_result WHERE roundtrip_m > .001 OR roundtrip_m IS NULL) THEN
        RAISE EXCEPTION 'Numerical round-trip check failed';
    END IF;
END $$;
SELECT count(*) AS converted_points, max(roundtrip_m) AS max_roundtrip_m FROM survey_result;
