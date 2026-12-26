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
import { cn } from "@/lib/utils"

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
          onDelete={async () => {
            await deleteReflection(note.id)
            setDraft(emptyNote)
            setEditing(false)
            setNote(null)
          }}
        />
      )}
      {note && !editing && (
        <div className="mt-4">
          <p className={cn(noteText, "whitespace-pre-wrap break-words")}>
            {note.body}
          </p>
          <div className="mt-2 flex min-h-11 items-center justify-between text-muted-foreground">
            <p className="flex items-center gap-2">
              {note.visibility === "shared" ? (
                <>
                  <PeopleIcon />
                  Shared with others
                </>
              ) : (
                <>
                  <LockIcon />
                  Only you can read this
                </>
              )}
            </p>
            <button
              type="button"
              aria-label="Edit note"
              onClick={() => {
                setDraft(note)
                setEditing(true)
              }}
              // Lines the pencil up with the edge of the text.
              className="-mr-3 inline-flex size-11 cursor-pointer items-center justify-center rounded outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <PencilIcon />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

/** The same for writing and reading, so that saving doesn't move the words. */
const noteText = "min-h-40 text-[17px] leading-relaxed"

const noteAction =
  "inline-flex min-h-11 cursor-pointer items-center rounded font-medium text-navy outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"

function NoteForm({
  label,
  note,
  canShare,
  onChange,
  onSave,
  onCancel,
  onDelete,
}: {
  label: string
  note: ReflectionContent
  canShare: boolean
  onChange: (note: ReflectionContent) => void
  onSave: () => Promise<void>
  onCancel?: () => void
  onDelete?: () => Promise<void>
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
        className={cn(
          noteText,
          "field-sizing-content block w-full resize-none bg-transparent outline-none placeholder:text-muted-foreground focus-visible:shadow-[0_1px_0_var(--navy)]",
        )}
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        {canShare && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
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
        <Button
          type="submit"
          disabled={!note.body.trim() || pending}
          className="ml-auto h-11 px-5"
        >
          Save
        </Button>
      </div>
      {onCancel && onDelete && (
        <div className="mt-2 flex justify-between">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className={noteAction}
          >
            Cancel
          </button>
          <ConfirmButton
            trigger={
              <button type="button" disabled={pending} className={noteAction}>
                Delete
              </button>
            }
            title="Delete this note?"
            description="You won't be able to get it back."
            confirmLabel="Delete note"
            cancelLabel="Keep note"
            failedMessage="Couldn't delete the note. Please try again."
            onConfirm={onDelete}
          />
        </div>
      )}
      {problem && (
        <p role="alert" className="mt-4">
          {problem}
        </p>
      )}
    </form>
  )
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 shrink-0 fill-none stroke-[1.75] stroke-current"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

const LockIcon = () => (
  <Icon>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </Icon>
)

const PeopleIcon = () => (
  <Icon>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </Icon>
)

const PencilIcon = () => (
  <Icon>
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    <path d="m15 5 4 4" />
  </Icon>
)
