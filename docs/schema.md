# Database schema

How LifeTogether's tables fit together, and the rules they follow. The tables
that exist are defined in
[`packages/db/src/schema.ts`](../packages/db/src/schema.ts). Tables and fields
marked **planned** are agreed but not built. Those marked **later** come after
the first release.

## The main ideas

- A **plan** lists what to read on day 1, day 2 and so on. It has no dates.
- A **plan run** is one time through a plan, by one person or several together.
  It gives every day of the plan a date.
- People **take part** in a run and **complete** its days. They can also
  write **reflections** on them.

For example, a family reads the New Testament on weekdays from 1 January 2027.
Mei takes part. Day 3 of the plan is Matthew 3, and day 3 of the run is Tuesday
5 January, so that is what she sees that morning.

Reading alone is a run with one participant. People join a run through an invite
link, so reading together doesn't need a group. A group, once they exist, is
only something a run can belong to: the run still has its own dates,
participants and reflections, and carries on if its group is deleted.

| Table                   | Holds                                   | Status  |
| ----------------------- | --------------------------------------- | ------- |
| `users` and sign-in     | Accounts, managed by Better Auth        | Built   |
| `bible_books`           | The 66 books and their chapter counts   | Built   |
| `plans`                 | Each plan's name and description        | Built   |
| `plan_passages`         | What to read on each day of a plan      | Built   |
| `plan_runs`             | Each time through a plan                | Built   |
| `plan_run_days`         | The date of each day in a run           | Built   |
| `plan_run_participants` | Who is following a run                  | Built   |
| `completed_days`        | Which days each person has completed    | Built   |
| `plan_run_invites`      | Links for joining a run                 | Built   |
| `app_invites`           | Links to the app, without a run         | Built   |
| `groups`                | Groups of people who read together      | Later   |
| `group_members`         | Who is in each group                    | Later   |
| `group_invites`         | Links for joining a group               | Later   |
| `reflections`           | What people write about a day's reading | Built   |
| `reactions`             | Responses to other people's reflections | Planned |

## Plans

- `plan_passages` holds references, never Bible text.
- A day can have several passages. Each stays within one book.
- A passage without verses covers whole chapters.
- A plan's passages must not change once a run uses it.

| Passage            | `book` | Start        | End          |
| ------------------ | ------ | ------------ | ------------ |
| Matthew 1          | `MAT`  | 1            | 1            |
| Genesis 1–2        | `GEN`  | 1            | 2            |
| Isaiah 52:13–53:12 | `ISA`  | 52, verse 13 | 53, verse 12 |

Plans and Bible books are added by migrations.

## Plan runs

- Starting a run takes a start date and the weekdays to read on, and gives
  every day of the plan a date.
- A run has at most one day on any date.
- The readings from the next unfinished one on, today or later, can be
  rescheduled. Any completed ahead of time are rescheduled with the rest, so the
  plan stays in order. Earlier ones stay as they were.
- Only the person in the run's `created_by` can reschedule, while they are still
  following it. It is empty once that person deletes their account.
- "Today" is the reader's own local date, which the app sends to the API.
- Someone can follow several plans, but the app is designed around one.
- Ending a plan sets the participant's `ended_at`. Runs, their days and their
  participants are never deleted for this, because reflections will belong to
  them. An ended plan can only be picked up again through an invite link.

**Planned** fields:

| Table                   | Field              | Type               | Notes                                                                          |
| ----------------------- | ------------------ | ------------------ | ------------------------------------------------------------------------------ |
| `plan_runs`             | `group_id`         | → groups, optional | Later. Empty without a group, or once the group is deleted                     |
| `plan_run_participants` | `shares_completed` | boolean            | Whether others in the run can see that this person completed a day. Starts off |

### `plan_run_invites`

| Field         | Type        | Notes                                         |
| ------------- | ----------- | --------------------------------------------- |
| `code`        | text        | Key. Long and random, used in the invite link |
| `plan_run_id` | → plan_runs |                                               |
| `created_by`  | → users     |                                               |
| `created_at`  | timestamptz |                                               |
| `expires_at`  | timestamptz | 7 days after `created_at`                     |

- Any number of people can join with a link until it expires. They stay when it
  does.
- Anyone following the run can create a link. It shows the run's plan and who
  made the link, even to someone who isn't signed in.
- A link also brings back someone who has left the run, which empties their
  `ended_at`. Their completed days and reflections are still there.
- These links are for runs without a group. A group's runs are joined through
  the group.

## Inviting someone to the app

### `app_invites`

| Field        | Type        | Notes                                         |
| ------------ | ----------- | --------------------------------------------- |
| `code`       | text        | Key. Long and random, used in the invite link |
| `created_by` | → users     |                                               |
| `created_at` | timestamptz |                                               |
| `expires_at` | timestamptz | 7 days after `created_at`                     |

- Anyone with an account can create a link. It works like a run's link, except
  that there is no run to join.

## Completed days

### `completed_days`

A row means the person has completed that day's reading. A missed day has no
row, and undoing it deletes the row.

| Field          | Type        | Notes                                                  |
| -------------- | ----------- | ------------------------------------------------------ |
| `plan_run_id`  | → plan_runs | Key                                                    |
| `user_id`      | → users     | Key                                                    |
| `day`          | int         | Key. Must be a day in the run, which the API checks    |
| `completed_at` | timestamptz | When they tapped it, which can be after the day's date |

- Any day can be completed at any time, and fills in its own date on the
  calendar.
- It covers the whole day, even when the day has several passages.
- It counts for one run only.
- Nobody else can see someone's calendar or totals. With `shares_completed` on,
  others see only that they have completed the day being looked at.

## Groups (later)

Being in a group does not sign someone up for its runs. They join each one.

### `groups`

| Field        | Type        | Notes |
| ------------ | ----------- | ----- |
| `id`         | uuid        | Key   |
| `name`       | text        |       |
| `created_at` | timestamptz |       |

### `group_members`

| Field       | Type        | Notes                                                |
| ----------- | ----------- | ---------------------------------------------------- |
| `group_id`  | → groups    | Key                                                  |
| `user_id`   | → users     | Key                                                  |
| `role`      | enum        | `owner` or `member`. A group can have several owners |
| `joined_at` | timestamptz |                                                      |

- An only owner has to make someone else an owner before leaving, unless they
  are the last member. If they delete their account, the longest-standing
  member becomes the owner.
- An owner can delete the group. That removes its memberships and invites. Its
  runs lose their group but keep their participants, calendars and reflections.
- Joining a group's run requires being in the group, so nobody new can join a
  run once its group is deleted.

### `group_invites`

| Field        | Type        | Notes                                         |
| ------------ | ----------- | --------------------------------------------- |
| `code`       | text        | Key. Long and random, used in the invite link |
| `group_id`   | → groups    |                                               |
| `created_by` | → users     |                                               |
| `created_at` | timestamptz |                                               |
| `expires_at` | timestamptz | 7 days after `created_at`                     |

- Any member can create a link, and a group can have several at once.
- Any number of people can join with a link until it expires.
- An owner can cancel a link early, which deletes its row.
- People who have already joined stay when a link expires.

## Reflections

The app calls these "notes", since people may write a prayer or a question too.

### `reflections`

| Field         | Type                  | Notes                                          |
| ------------- | --------------------- | ---------------------------------------------- |
| `id`          | uuid                  | Key                                            |
| `plan_run_id` | → plan_runs           |                                                |
| `day`         | int                   | Must be a day in the run, which the API checks |
| `author_id`   | → users               | Must be a participant in the run               |
| `body`        | text                  |                                                |
| `visibility`  | enum                  | `private` or `shared`. Starts as `private`     |
| `created_at`  | timestamptz           |                                                |
| `edited_at`   | timestamptz, optional | Empty until edited                             |

- A reflection can be up to 10,000 characters long.
- A shared reflection is visible to the run's participants, not the whole
  group. That includes people who join later, and it stays when its author
  leaves the run.
- Authors can switch between private and shared at any time. While a reflection
  is private, its reactions are hidden from everyone else.
- A person has one reflection for each day of a run.
- When reading alone, the app doesn't offer to share.

### `reactions` (planned)

| Field           | Type          | Notes                        |
| --------------- | ------------- | ---------------------------- |
| `reflection_id` | → reflections | Key                          |
| `user_id`       | → users       | Key                          |
| `emoji`         | text          | Any single emoji, such as 🙏 |
| `created_at`    | timestamptz   |                              |

- Each person has one reaction per reflection. Choosing another emoji replaces
  it, and choosing the same one removes it.
- The app shows who reacted with what, not only a count.

## Deleting an account (planned)

This deletes the person's group memberships, invites, run participation,
completed days, reflections and reactions. Reactions from others on their
reflections go too. Groups and runs they started stay for everyone else.
