CREATE TABLE IF NOT EXISTS analytics_counts (
  cohort_date TEXT NOT NULL,
  event TEXT NOT NULL CHECK(event IN ('cohort_start','journey_started','task_done','first_task_done','stuck','returned_d1','returned_within7','upcoming_interest')),
  area TEXT NOT NULL DEFAULT '',
  count INTEGER NOT NULL DEFAULT 0 CHECK(count >= 0),
  CHECK((event = 'upcoming_interest' AND area IN ('gaming','health','finance','robotics','social','identity')) OR (event <> 'upcoming_interest' AND area = '')),
  PRIMARY KEY(cohort_date,event,area)
);
