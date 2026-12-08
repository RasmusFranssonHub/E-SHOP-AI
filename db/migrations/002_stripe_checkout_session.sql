BEGIN;

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS stripe_checkout_session_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS orders_stripe_checkout_session_id_idx
    ON public.orders (stripe_checkout_session_id);

COMMIT;
