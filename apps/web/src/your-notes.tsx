import { type FormEvent, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ConfirmButton } from "@/confirm-button"
import {
  addReflection,
  deleteReflection,
  editReflection,
  type Reflection,
} from "@/lib/api"

/** Where someone writes about a reading, and sees what they have written. */
export function YourNotes({
  planRunId,
  date,
  initial,
  onUnsavedChange,
}: {
  planRunId: string
  date: string
  initial: Reflection[]
  /** Called with whether there is writing that has not been saved. */
  onUnsavedChange: (unsaved: boolean) => void
}) {
  const [notes, setNotes] = useState(initial)
  const [draft, setDraft] = useState("")
  const [editing, setEditing] = useState<Reflection>()

  const unsaved = draft.trim() !== "" || editing !== undefined
  useEffect(() => onUnsavedChange(unsaved), [unsaved, onUnsavedChange])

  return (
    <section className="mt-8">
      <h2 className="font-heading text-[28px] leading-tight tracking-[-0.02em] md:text-3xl">
        Your notes
      </h2>
      <ul>
        {notes.map((note) => (
          <li key={note.id} className="border-b py-4">
            {editing?.id === note.id ? (
              <NoteForm
                label="Edit your note"
                body={editing.body}
                onChange={(body) => setEditing({ ...note, body })}
                onCancel={() => setEditing(undefined)}
                onSave={async () => {
                  const saved = await editReflection(note.id, editing.body)
                  setNotes((current) =>
                    current.map((other) =>
                      other.id === saved.id ? saved : other,
                    ),
                  )
                  setEditing(undefined)
                }}
              />
            ) : (
              <>
                <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed">
                  {note.body}
                </p>
                {!editing && (
                  <div className="mt-1 flex gap-6">
                    <button
                      type="button"
                      onClick={() => setEditing(note)}
                      className={noteAction}
                    >
                      Edit
                    </button>
                    <ConfirmButton
                      trigger={
                        <button type="button" className={noteAction}>
                          Delete
                        </button>
                      }
                      title="Delete this note?"
                      description="You won't be able to get it back."
                      confirmLabel="Delete note"
                      cancelLabel="Keep note"
                      failedMessage="Couldn't delete the note. Please try again."
                      onConfirm={async () => {
                        await deleteReflection(note.id)
                        setNotes((current) =>
                          current.filter(({ id }) => id !== note.id),
                        )
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      {/* One form at a time, so it is clear what Save will save. */}
      {!editing && (
        <NoteForm
          label="Write a note"
          body={draft}
          onChange={setDraft}
          onSave={async () => {
            const added = await addReflection(planRunId, { date, body: draft })
            setNotes((current) => [...current, added])
            setDraft("")
          }}
        />
      )}
    </section>
  )
}

const noteAction =
  "inline-flex min-h-11 cursor-pointer items-center rounded font-medium text-navy outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function NoteForm({
  label,
  body,
  onChange,
  onCancel,
  onSave,
}: {
  label: string
  body: string
  onChange: (body: string) => void
  onCancel?: () => void
  onSave: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setFailed(false)
    setPending(true)
    try {
      await onSave()
    } catch {
      setFailed(true)
    }
    setPending(false)
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <textarea
        aria-label={label}
        placeholder="A reflection, a prayer, or a question"
        value={body}
        onChange={(event) => onChange(event.target.value)}
        readOnly={pending}
        maxLength={10_000}
        className="field-sizing-content block min-h-32 w-full resize-none rounded-[10px] border border-field bg-card px-3.5 py-3 text-[17px] leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <div className="mt-3 flex gap-3">
        <Button
          type="submit"
          disabled={!body.trim() || pending}
          className="grow md:grow-0"
        >
          Save
        </Button>
        {onCancel && (
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={pending}
            className="grow border-field md:grow-0"
          >
            Cancel
          </Button>
        )}
      </div>
      {failed && (
        <p role="alert" className="mt-4">
          Couldn't save your note. Please try again.
        </p>
      )}
    </form>
  )
}
