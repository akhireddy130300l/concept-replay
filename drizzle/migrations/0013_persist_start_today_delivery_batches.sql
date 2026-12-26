CREATE TABLE public.start_today_deliveries (
 user_id uuid NOT NULL, delivery_date date NOT NULL, edition text NOT NULL CHECK (edition IN ('daily','sunday')),
 payload jsonb NOT NULL, accepted_at timestamptz,
 PRIMARY KEY(user_id,delivery_date,edition)
);
GRANT ALL ON public.start_today_deliveries TO service_role;
REVOKE ALL ON public.start_today_deliveries FROM anon,authenticated;
ALTER TABLE public.start_today_deliveries ENABLE ROW LEVEL SECURITY;
CREATE INDEX start_today_deliveries_date_idx ON public.start_today_deliveries(delivery_date);
