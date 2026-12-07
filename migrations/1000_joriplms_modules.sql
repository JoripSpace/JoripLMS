INSERT INTO site_settings (setting_key, setting_value, updated_at)
VALUES (
  'enabled_modules',
  '["dashboard","users","lms","media","audit","modules","settings"]',
  CAST(strftime('%s', 'now') AS INTEGER) * 1000
)
ON CONFLICT(setting_key) DO UPDATE SET
  setting_value = excluded.setting_value,
  updated_at = excluded.updated_at;
