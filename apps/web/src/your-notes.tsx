import { type FormEvent, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ConfirmButton } from "@/confirm-button"
import {
  type ApiError,
  addReflection,
  deleteReflection,
  editReflection,
  type Reflection,
  type ReflectionContent,
} from "@/lib/api"

const emptyNote: ReflectionContent = { body: "", visibility: "private" }

/** Where someone writes about a reading, and sees what they have written. */
export function YourNotes({
  planRunId,
  date,
  initial,
  hasOthers,
  onUnsavedChange,
}: {
  planRunId: string
  date: string
  /** What they have already written, if anything. */
  initial: Reflection | null
  /** Whether there is anyone to share with. */
  hasOthers: boolean
  /** Called with whether there is writing that has not been saved. */
  onUnsavedChange: (unsaved: boolean) => void
}) {
  const [note, setNote] = useState(initial)
  /** What is being written, for a new note or an edit. */
  const [draft, setDraft] = useState(emptyNote)
  const [editing, setEditing] = useState(false)

  const unsaved = note ? editing : draft.body.trim() !== ""
  useEffect(() => onUnsavedChange(unsaved), [unsaved, onUnsavedChange])

  return (
    <section className="mt-8">
      <h2 className="font-heading text-[28px] leading-tight tracking-[-0.02em] md:text-3xl">
        Your notes
      </h2>
      {!note && (
        <NoteForm
          key="new"
          label="Write a note"
          note={draft}
          canShare={hasOthers}
          onChange={setDraft}
          onSave={async () =>
            setNote(await addReflection(planRunId, { date, ...draft }))
          }
        />
      )}
      {note && editing && (
        <NoteForm
          key="edit"
          label="Edit your note"
          note={draft}
          canShare={hasOthers || note.visibility === "shared"}
          onChange={setDraft}
          onCancel={() => setEditing(false)}
          onSave={async () => {
            setNote(await editReflection(note.id, draft))
            setEditing(false)
          }}
        />
      )}
      {note && !editing && (
        <div className="mt-4">
          <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed">
            {note.body}
          </p>
          {note.visibility === "shared" && (
            <p className="mt-1 text-muted-foreground">Shared with others</p>
          )}
          <div className="mt-1 flex gap-6">
            <button
              type="button"
              onClick={() => {
                setDraft(note)
                setEditing(true)
              }}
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
                setDraft(emptyNote)
                setNote(null)
              }}
            />
          </div>
        </div>
      )}
    </section>
  )
}

const noteAction =
  "inline-flex min-h-11 cursor-pointer items-center rounded font-medium text-navy outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function NoteForm({
  label,
  note,
  canShare,
  onChange,
  onCancel,
  onSave,
}: {
  label: string
  note: ReflectionContent
  canShare: boolean
  onChange: (note: ReflectionContent) => void
  onCancel?: () => void
  onSave: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<string>()

  async function submit(event: FormEvent) {
    event.preventDefault()
    setProblem(undefined)
    setPending(true)
    try {
      await onSave()
    } catch (error) {
      setProblem(
        (error as ApiError).status === 409
          ? "You've already saved a note for this reading, perhaps on another device. Copy what you've written here, then reload the page to add it."
          : "Couldn't save your note. Please try again.",
      )
    }
    setPending(false)
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <textarea
        aria-label={label}
        placeholder="A reflection, a prayer, or a question"
        value={note.body}
        onChange={(event) => onChange({ ...note, body: event.target.value })}
        readOnly={pending}
        maxLength={10_000}
        className="field-sizing-content block min-h-32 w-full resize-none rounded-[10px] border border-field bg-card px-3.5 py-3 text-[17px] leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      {canShare && (
        <label className="mt-1 flex min-h-11 w-fit cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={note.visibility === "shared"}
            disabled={pending}
            onChange={(event) =>
              onChange({
                ...note,
                visibility: event.target.checked ? "shared" : "private",
              })
            }
            className="size-5 accent-navy"
          />
          Share with others
        </label>
      )}
      <div className="mt-3 flex gap-3">
        <Button
          type="submit"
          disabled={!note.body.trim() || pending}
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
      {problem && (
        <p role="alert" className="mt-4">
          {problem}
        </p>
      )}
    </form>
  )
}
