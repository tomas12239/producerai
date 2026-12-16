-- PayPal order fields for hosted approval checkout.
-- Run this against the producerai Supabase database before enabling PayPal.
-- The application uses DB_TABLE_PREFIX=producerai_, so the orders table is
-- public.producerai_orders in production.

ALTER TABLE public.producerai_orders
ADD COLUMN IF NOT EXISTS payment_provider VARCHAR(20) NOT NULL DEFAULT 'stripe',
ADD COLUMN IF NOT EXISTS paypal_order_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS paypal_capture_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS paypal_payer_email VARCHAR(255),
ADD COLUMN IF NOT EXISTS paypal_status VARCHAR(50);

CREATE INDEX IF NOT EXISTS idx_producerai_orders_paypal_order_id ON public.producerai_orders(paypal_order_id);
CREATE INDEX IF NOT EXISTS idx_producerai_orders_payment_provider ON public.producerai_orders(payment_provider);

-- Existing Stripe subscription field sub_id is reused for PayPal subscription ids.
