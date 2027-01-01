-- Current decision from the same view used by V10.4.1. No queue or batch filter.
SELECT v.job, v.agency, v.agency_state, v.title, v.decision, v.reason,
       p.year::text, to_jsonb(p)->>'ref', to_jsonb(p)->>'reference'
FROM toll_history.rfp_screening v
LEFT JOIN toll_history.procurement p ON p.job=v.job
ORDER BY v.job
