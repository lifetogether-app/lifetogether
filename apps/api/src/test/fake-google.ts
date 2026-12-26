import { generateKeyPairSync, sign } from "node:crypto"
import { vi } from "vitest"

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
})

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url")

/**
 * Answers the requests that sign-in makes to Google, as if `person` had just
 * approved it. Any other request fails. Undo with vi.unstubAllGlobals().
 */
export function stubGoogle(person: {
  sub: string
  name: string
  email: string
  email_verified?: boolean
}) {
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${encode({ alg: "RS256", kid: "test" })}.${encode({
    iss: "https://accounts.google.com",
    aud: "test-client",
    iat: now,
    exp: now + 3600,
    email_verified: true,
    ...person,
  })}`
  const signature = sign("RSA-SHA256", Buffer.from(unsigned), privateKey)

  const answers: Record<string, object> = {
    "https://oauth2.googleapis.com/token": {
      access_token: "test-access-token",
      token_type: "Bearer",
      expires_in: 3600,
      scope: "openid email profile",
      id_token: `${unsigned}.${signature.toString("base64url")}`,
    },
    "https://www.googleapis.com/oauth2/v3/certs": {
      keys: [{ ...publicKey.export({ format: "jwk" }), kid: "test" }],
    },
  }

  vi.stubGlobal("fetch", async (input: string | URL | Request) => {
    const url = input instanceof Request ? input.url : String(input)
    const answer = answers[url]
    if (!answer) throw new Error(`Unexpected request to ${url}`)
    return Response.json(answer)
  })
}
