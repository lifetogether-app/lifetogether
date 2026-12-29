# Working on LifeTogether

LifeTogether helps Christians live out spiritual disciplines together, starting
with Bible reading plans.

Read these before planning or changing anything they cover:

- [docs/decisions.md](docs/decisions.md): what the app is for, how it works, how
  it looks, and the rules for ESV text
- [docs/schema.md](docs/schema.md): the database design, including tables that
  aren't built yet

If a request goes against a decision, say so and ask. When a decision is made or
changed, update the document in the same branch.

## Commands

- `pnpm run dev` starts Postgres, runs migrations, and starts the API and web app
- `pnpm format` fixes formatting
- `pnpm validate` runs `lint`, `typecheck`, `test` and `build`, as CI does. The
  tests need Docker
- `pnpm db:generate` creates a migration after a change to
  `packages/db/src/schema.ts`. Never edit a migration that has been merged

## Working together

- Do one feature at a time, in small commits that each make sense alone.
- Commit on a feature branch, then stop so the commits can be reviewed. Don't
  push until asked.
- Don't use `gh` or open pull requests. Hand over a title and a description that
  follows `.github/pull_request_template.md`, with the checklist left unticked.
- Run `pnpm validate` before calling work done. If it fails, fix the cause.
  Don't weaken types, lint rules or tests to make it pass.
- Fold review fixes into the commit they belong to.

## Code and docs

- Prefer simple code. Comment only to explain a reason that isn't obvious, not
  to describe a field.
- Test behaviour, including what happens when something fails.
- Docs describe how things are now, not how they changed.
- Never write down secrets or where they are kept.
- Keep the README to its one line.
