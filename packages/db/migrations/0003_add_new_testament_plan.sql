-- The New Testament, one chapter a day.
WITH plan AS (
	INSERT INTO "plans" ("name") VALUES ('New Testament') RETURNING "id"
)
INSERT INTO "plan_passages" ("plan_id", "day", "order_in_day", "book", "start_chapter", "end_chapter")
SELECT
	plan."id",
	row_number() OVER (ORDER BY books."position", chapter),
	1,
	books."code",
	chapter,
	chapter
FROM plan
CROSS JOIN "bible_books" AS books
CROSS JOIN LATERAL generate_series(1, books."chapters") AS chapter
WHERE books."position" >= 40; -- Matthew
