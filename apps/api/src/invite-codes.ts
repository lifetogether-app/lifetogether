import { randomBytes } from "node:crypto"

const lifetime = 7 * 24 * 60 * 60 * 1000

export const newInviteCode = () => randomBytes(16).toString("base64url")

export const inviteExpiry = () => new Date(Date.now() + lifetime)
