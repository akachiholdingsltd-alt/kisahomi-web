-- Migration 016: Allow 'card' alongside 'mpesa_stk' in orders.payment_method
-- Keeps legacy values valid so existing historical order rows are never disrupted.

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_payment_method_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_method_check
  CHECK (payment_method IN ('mpesa_stk', 'card', 'mpesa_paybill', 'bank_transfer', 'credit_invoice'));
