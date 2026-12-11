-- Monthly medicine savings programme (configurable from admin) + savings call-back enquiries.
ALTER TABLE shop_settings
  ADD COLUMN savings_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN savings_min_pct INTEGER NOT NULL DEFAULT 30 CHECK (savings_min_pct BETWEEN 0 AND 90),
  ADD COLUMN savings_max_pct INTEGER NOT NULL DEFAULT 60 CHECK (savings_max_pct BETWEEN 0 AND 90);

-- 'products' = normal product enquiry, 'savings' = monthly-medicine call-back request (no items).
ALTER TABLE enquiries
  ADD COLUMN kind TEXT NOT NULL DEFAULT 'products' CHECK (kind IN ('products','savings')),
  ADD COLUMN monthly_spend_paise INTEGER CHECK (monthly_spend_paise IS NULL OR monthly_spend_paise >= 0);
CREATE INDEX ix_enquiries_kind ON enquiries (kind);
