-- Bind documents to the job directly. Never infer job from a similar title or agency.
SELECT DISTINCT s.job, s.sha, s.url, s.title, p.status, h.reference
FROM toll_history.source s
LEFT JOIN toll_history.collector_parse p ON p.sha=s.sha
LEFT JOIN toll_history.collector_solicitation h ON h.sha=s.sha
WHERE s.role='solicitation' AND s.job=ANY(%s)
ORDER BY 1,2,3,4
