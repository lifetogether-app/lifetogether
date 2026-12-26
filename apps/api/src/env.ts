import { z } from "zod"

const envSchema = z.object({
  APP_URL: z.url({ protocol: /^https?$/ }),
  APPROVED_EMAILS: z
    .string()
    .default("")
    .transform((emails) =>
      emails
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    ),
  BETTER_AUTH_SECRET: z.string().min(32),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // An empty value, as in .env.example, counts as not set.
  ESV_API_KEY: z
    .string()
    .optional()
    .transform((key) => key || undefined),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  // Closed unless told otherwise, so that a mistake never opens the app.
  SIGN_UPS: z.enum(["invite", "open", ""]).default("invite"),
})

/** Reads the API's settings, or throws an error naming every bad one. */
export function parseEnv(source: Record<string, string | undefined>) {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    )
  }
  return result.data
}
