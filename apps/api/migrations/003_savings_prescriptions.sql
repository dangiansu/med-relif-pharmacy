-- Prescription uploads for monthly-savings call-backs (private files, served only to admins).
ALTER TABLE enquiries ADD COLUMN prescription_keys TEXT[] NOT NULL DEFAULT '{}';
