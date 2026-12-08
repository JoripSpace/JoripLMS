-- Operator replies shown under a learner review.
ALTER TABLE joriplms_course_reviews ADD COLUMN reply_body TEXT CHECK(reply_body IS NULL OR length(reply_body) BETWEEN 1 AND 1000);
ALTER TABLE joriplms_course_reviews ADD COLUMN reply_at INTEGER;
ALTER TABLE joriplms_course_reviews ADD COLUMN reply_by TEXT;
