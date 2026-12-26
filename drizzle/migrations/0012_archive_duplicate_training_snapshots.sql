ALTER TABLE public.swing_training_examples ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.swing_training_examples ADD COLUMN IF NOT EXISTS archive_reason text;
CREATE INDEX IF NOT EXISTS swing_training_examples_active_key_idx ON public.swing_training_examples(ticker,historical_date,checked_date_et,dataset_version) WHERE deleted_at IS NULL;
WITH ranked AS (
 SELECT e.id, first_value(e.id) OVER w AS canonical_id, row_number() OVER w AS rn
 FROM public.swing_training_examples e
 LEFT JOIN public.swing_training_outcomes o ON o.training_example_id=e.id
 WHERE e.deleted_at IS NULL
 WINDOW w AS (PARTITION BY e.ticker, COALESCE(e.historical_date,e.checked_date_et::date),e.dataset_version ORDER BY CASE WHEN o.label_10_session IN ('positive','negative','flat') THEN 0 ELSE 1 END, CASE WHEN e.training_source='live' THEN 0 ELSE 1 END,e.checked_at ASC NULLS LAST,e.id ASC)
)
UPDATE public.swing_training_examples e SET deleted_at=now(),archive_reason='duplicate snapshot; retained canonical '||ranked.canonical_id::text FROM ranked WHERE e.id=ranked.id AND ranked.rn>1;
DO $body$ DECLARE n text; definition text; BEGIN
 FOREACH n IN ARRAY ARRAY['ml_training_dataset_v2','ml_training_dataset_v3'] LOOP
  definition := rtrim(pg_get_viewdef(('public.'||n)::regclass,true), E';\n ');
  EXECUTE 'CREATE OR REPLACE VIEW public.'||quote_ident(n)||' WITH (security_invoker=true) AS '||definition||' WHERE e.deleted_at IS NULL';
 END LOOP;
END $body$;
COMMENT ON COLUMN public.swing_training_examples.deleted_at IS 'Soft archive only; retained for audit and historical prediction references.';