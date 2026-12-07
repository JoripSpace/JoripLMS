-- Expand the original LMS defaults. Keep explicitly customized module sets.
UPDATE site_settings
SET setting_value = '["dashboard","users","lms","media","audit","modules","settings","shop","posts","inquiries","forms"]',
    updated_at = unixepoch() * 1000
WHERE setting_key = 'enabled_modules'
  AND setting_value = '["dashboard","users","lms","media","audit","modules","settings"]';
