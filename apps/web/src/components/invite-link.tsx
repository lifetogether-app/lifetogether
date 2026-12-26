import { useState } from "react"
import { ErrorMessage } from "@/components/error-message"
import { TextField } from "@/components/text-field"
import { Button } from "@/components/ui/button"

/** Makes a link when asked, to share or copy. */
export function InviteLink({
  create,
}: {
  create: () => Promise<{ code: string }>
}) {
  const [link, setLink] = useState<string>()
  const [pending, setPending] = useState(false)
  const [copied, setCopied] = useState(false)
  const [problem, setProblem] = useState<string>()

  async function getLink() {
    setProblem(undefined)
    setPending(true)
    try {
      const { code } = await create()
      setLink(`${window.location.origin}/join/${code}`)
    } catch {
      setProblem("Couldn't make a link. Please try again.")
    }
    setPending(false)
  }

  async function copy(text: string) {
    setProblem(undefined)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
      setProblem("Couldn't copy the link. You can select it and copy it.")
    }
  }

  return (
    <>
      {link ? (
        <>
          <TextField
            label="Invite link"
            readOnly
            value={link}
            onFocus={(event) => event.target.select()}
            className="mt-6"
          />
          <div className="mt-3 flex gap-3">
            {/* Only some browsers can open the device's own share menu. */}
            {"share" in navigator && (
              <Button
                className="grow"
                onClick={() =>
                  // Closing the menu without sharing is reported as an error.
                  navigator.share({ url: link }).catch(() => {})
                }
              >
                Share
              </Button>
            )}
            <Button
              variant="outline"
              className="grow"
              onClick={() => copy(link)}
            >
              Copy link
            </Button>
          </div>
          <p className="mt-4 text-muted-foreground">
            Anyone with this link can join for the next 7 days.
          </p>
        </>
      ) : (
        <Button className="mt-6 w-full" disabled={pending} onClick={getLink}>
          Get a link
        </Button>
      )}
      <p role="status" className="mt-4">
        {copied && "Link copied."}
      </p>
      {problem && <ErrorMessage>{problem}</ErrorMessage>}
    </>
  )
}
