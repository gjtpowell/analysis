-- Limited extracts for the local search index; no binaries or individual prices.
WITH keys AS (SELECT DISTINCT sha FROM toll_history.source
 WHERE job=ANY(%s) AND role='solicitation' AND sha IS NOT NULL)
SELECT keys.sha,f.page,f.excerpt
FROM keys CROSS JOIN LATERAL (
 SELECT page,left(excerpt,550) AS excerpt FROM toll_history.collector_facts
 WHERE sha=keys.sha AND kind IN ('rfp','solicitation') AND length(trim(excerpt))>50
 ORDER BY page,seq LIMIT 2
) f ORDER BY keys.sha,f.page
