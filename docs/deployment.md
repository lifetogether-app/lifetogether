# Deployment

`main` deploys to staging and `production` deploys to the real app. To release
what is on staging:

```bash
git push origin main:production
```

|          | Staging                           | Production                |
| -------- | --------------------------------- | ------------------------- |
| Web      | `staging.lifetogetherapp.com`     | `lifetogetherapp.com`     |
| API      | `api-staging.lifetogetherapp.com` | `api.lifetogetherapp.com` |
| Database | its own Postgres                  | its own Postgres          |

- Vercel serves the web app and Railway runs the API and Postgres.
- Browsers only use the web address. Vercel forwards `/api` to the API of the
  same environment, as set in [`vercel.json`](../apps/web/vercel.json). This
  keeps sign-in cookies on one site.
- Other branches get a preview address from Vercel, which has no API behind it.
- The API's image runs any new migrations before it starts. If one fails, the
  old version keeps running.

## Setting up Railway

One project with two environments, `staging` and `production`. In each:

1. Add a Postgres 18 database.
2. Add a service from this repository, on the environment's branch. It finds the
   `Dockerfile` and [`railway.json`](../railway.json) at the root.
3. Set its variables, which [`.env.example`](../.env.example) describes:

   | Variable               | Value                                               |
   | ---------------------- | --------------------------------------------------- |
   | `DATABASE_URL`         | `${{Postgres.DATABASE_URL}}`                        |
   | `APP_URL`              | The web address, with `https://` and no slash after |
   | `BETTER_AUTH_SECRET`   | A new one for each environment                      |
   | `GOOGLE_CLIENT_ID`     | From the environment's own Google client            |
   | `GOOGLE_CLIENT_SECRET` | From the same client                                |
   | `APPROVED_EMAILS`      | At least one, or nobody can get in to invite others |
   | `SIGN_UPS`             | Leave out                                           |
   | `ESV_API_KEY`          | The same one everywhere                             |

   Railway sets `PORT` itself.

4. Add the API address as a custom domain.
5. In production, turn on backups for Postgres.

## Setting up Vercel

One project, with `apps/web` as its root directory and no variables.

1. Set the production branch to `production`.
2. Add `lifetogetherapp.com`, and `www.lifetogetherapp.com` redirecting to it.
3. Add `staging.lifetogetherapp.com` and assign it to the `main` branch.
4. Turn off Vercel Authentication, or staging asks for a Vercel login.

## DNS

Railway and Vercel each show the records to add for a domain. Copy them to
Namecheap under Advanced DNS, and remove its parking records for `@` and `www`.

## Google sign-in

Make one OAuth client (type: Web application) for each environment. Its only
redirect URI is `https://<web address>/api/auth/callback/google`. Publish the
consent screen, or only listed test users can sign in. That needs a home page,
`https://lifetogetherapp.com`, and a privacy policy,
`https://lifetogetherapp.com/privacy`.

`hello@lifetogetherapp.com`, which the privacy page gives, is forwarded by
Namecheap.
