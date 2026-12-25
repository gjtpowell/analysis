-- Client-side export; does not require database server filesystem access.
\copy (SELECT * FROM survey_result ORDER BY id) TO 'postgis_points.csv' WITH (FORMAT csv, HEADER true)
