import { useState } from "react"
import { Button } from "@/components/ui/button"
import { getSharedReflections, type SharedReflection } from "@/lib/api"

/** What others have shared about a reading, out of sight until asked for. */
export function OthersNotes({
  planRunId,
  date,
}: {
  planRunId: string
  date: string
}) {
  const [notes, setNotes] = useState<SharedReflection[]>()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function open() {
    setFailed(false)
    setPending(true)
    try {
      setNotes(await getSharedReflections(planRunId, date))
    } catch {
      setFailed(true)
    }
    setPending(false)
  }

  if (!notes) {
    return (
      <div className="mt-8">
        <Button
          variant="link"
          onClick={open}
          disabled={pending}
          focusableWhenDisabled
          className="px-0"
        >
          Read notes from others
        </Button>
        {failed && (
          <p role="alert">Couldn't load their notes. Please try again.</p>
        )}
      </div>
    )
  }
  return (
    <section className="mt-10">
      <h2 className="font-heading text-[28px] leading-tight tracking-[-0.02em] md:text-3xl">
        Notes from others
      </h2>
      {notes.length === 0 && (
        <p className="mt-4">Nobody else has shared a note today.</p>
      )}
      <ul>
        {notes.map(({ id, author, body }) => (
          <li key={id} className="border-b py-4">
            <p className="font-semibold">{author}</p>
            <p className="mt-1 whitespace-pre-wrap break-words text-[17px] leading-relaxed">
              {body}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
