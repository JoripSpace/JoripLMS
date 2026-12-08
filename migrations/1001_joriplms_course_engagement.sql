-- Learner reviews and wishlists for the JoripLMS learner site.
CREATE TABLE IF NOT EXISTS joriplms_course_reviews (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  body TEXT NOT NULL CHECK(length(body) BETWEEN 10 AND 1000),
  status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','hidden')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(course_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_joriplms_reviews_course ON joriplms_course_reviews(course_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_joriplms_reviews_recent ON joriplms_course_reviews(status, created_at DESC);

CREATE TABLE IF NOT EXISTS joriplms_course_wishlists (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(user_id, course_id)
);
CREATE INDEX IF NOT EXISTS idx_joriplms_wishlists_course ON joriplms_course_wishlists(course_id);
