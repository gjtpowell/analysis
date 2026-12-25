\set ON_ERROR_STOP on
\timing on
SELECT PostGIS_Full_Version();
BEGIN;
\ir postgis_setup.sql
\ir postgis_batch_convert.sql
\ir postgis_export.sql
DROP VIEW survey_result;
COMMIT;
