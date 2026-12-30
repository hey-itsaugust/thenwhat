CREATE TABLE IF NOT EXISTS visitor_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  answer TEXT NOT NULL CHECK(answer IN ('yes','partly','no')),
  comment TEXT NOT NULL DEFAULT '' CHECK(length(comment)<=300)
);
