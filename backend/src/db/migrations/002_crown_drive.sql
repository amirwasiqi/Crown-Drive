-- Rebrand only the original catalogue defaults. Keep custom settings and customer records.
UPDATE company_settings SET value = jsonb_set(value, '{name}', '"Crown Drive"')
WHERE key = 'brand' AND value->>'name' = 'AutoLux';
UPDATE company_settings SET value = jsonb_set(value, '{email}', '"hello@crowndrive.example"')
WHERE key = 'brand' AND value->>'email' = 'hello@autolux.example';
UPDATE company_settings SET value = '{}'::jsonb
WHERE key = 'social' AND value = '{"instagram":"https://instagram.com/autolux","facebook":"https://facebook.com/autolux","x":"https://x.com/autolux","youtube":"https://youtube.com/@autolux"}'::jsonb;

UPDATE branches SET name = replace(name, 'AutoLux ', 'Crown Drive ')
WHERE name IN ('AutoLux Beverly Hills','AutoLux Miami','AutoLux Manhattan','AutoLux Chicago','AutoLux Dallas','AutoLux Las Vegas');
UPDATE branches SET email = replace(email, '@autolux.example', '@crowndrive.example')
WHERE email LIKE '%@autolux.example';
UPDATE vehicles SET description = replace(description, 'Each AutoLux vehicle', 'Each Crown Drive vehicle')
WHERE description LIKE '%Each AutoLux vehicle is inspected,%';
UPDATE products SET specs = jsonb_set(specs, '{Brand}', '"Crown Drive"') WHERE specs->>'Brand' = 'AutoLux';

CREATE INDEX IF NOT EXISTS email_verification_recent ON email_verifications (user_id, created_at) WHERE used_at IS NULL;
