-- The decision, reason and *current revision* must match before attaching a citation.
SELECT DISTINCT ON (v.job) v.job, a.sha, a.locator, left(a.quote,850), a.decision,
       'V7 '||a.model||' | '||a.reason AS reason
FROM toll_history.rfp_v7_candidates v
JOIN toll_history.rfp_ai_v7 a ON a.job=v.job AND a.revision=v.revision
WHERE v.job=ANY(%s)
ORDER BY v.job, (a.decision<>'uncertain') DESC, a.screened DESC, a.model
