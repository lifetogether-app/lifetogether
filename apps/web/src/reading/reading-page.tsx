import { Toast } from "@base-ui/react/toast"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { Link, useBeforeUnload, useBlocker, useParams } from "react-router"
import { BackLink } from "@/components/back-link"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { finishReading, type Passage, undoFinishReading } from "@/lib/api"
import { formatDate, isDate } from "@/lib/dates"
import { forgetPlanRuns, readingQuery } from "@/lib/queries"
import { useToday } from "@/lib/use-today"
import { cn } from "@/lib/utils"
import { PassageText } from "@/reading/passage-text"
import { YourNotes } from "@/reading/your-notes"

const finishedToast = "finished"
/** Longer than usual, so there is time to read it and reach the button. */
const undoTime = 10_000

/** Opens the date in the address, or today's reading without one. */
export function ReadingPage() {
  const { id = "", date: chosen } = useParams()
  const today = useToday()
  const day = chosen && isDate(chosen) ? chosen : today
  // Only the calendar leads to a chosen day.
  const back = chosen
    ? { to: `/calendar/${id}/${day}`, name: "Calendar" }
    : { to: "/", name: "Home" }
  const [date, setDate] = useState(day)
  const [hasUnsavedNote, setHasUnsavedNote] = useState(false)
  // Moving on to a new day would throw away a note that isn't saved yet.
  if (date !== day && !hasUnsavedNote) setDate(day)

  // Null on a day without a reading.
  const { data: reading, isLoadingError } = useQuery(readingQuery(id, date))

  const queryClient = useQueryClient()
  function setFinished(finished: boolean) {
    queryClient.setQueryData(
      readingQuery(id, date).queryKey,
      (current) => current && { ...current, finished },
    )
    forgetPlanRuns(queryClient)
  }

  const { add, close, update } = Toast.useToastManager()
  // Undoing hides the notes, so it is only offered until someone starts writing.
  useEffect(() => {
    if (hasUnsavedNote) close(finishedToast)
  }, [hasUnsavedNote, close])
  // biome-ignore lint/correctness/useExhaustiveDependencies: closes it when the day or plan changes, and on leaving.
  useEffect(() => () => close(finishedToast), [id, date, close])

  async function undoFinish() {
    try {
      await undoFinishReading(id, date)
      close(finishedToast)
      setFinished(false)
    } catch {
      update(finishedToast, {
        title: "Couldn't undo that. Please try again.",
        timeout: undoTime,
      })
    }
  }

  const leaving = useBlocker(hasUnsavedNote)
  // Reloading, closing the tab and other sites are out of the router's reach.
  useBeforeUnload((event) => {
    if (hasUnsavedNote) event.preventDefault()
  })

  const hasText = reading?.passages.some(({ text }) => text)

  return (
    <div className="min-h-dvh bg-card px-6 pt-2 pb-12 md:pt-5 md:pb-20">
      <ConfirmDialog
        open={leaving.state === "blocked"}
        onOpenChange={(open) => !open && leaving.reset?.()}
        title="Leave without saving?"
        description="What you've written will be lost."
        confirmLabel="Leave"
        cancelLabel="Keep writing"
        failedMessage="Couldn't leave the page. Please try again."
        onConfirm={async () => leaving.proceed?.()}
      />
      <div className="relative mx-auto max-w-160">
        <Ribbon />
        <BackLink to={back.to}>{back.name}</BackLink>
        <main className="mt-5 md:mt-8">
          <p className="text-muted-foreground md:text-[17px]">
            {formatDate(date)}
            {hasText && " · ESV"}
          </p>
          {isLoadingError && (
            <p role="alert" className="mt-4">
              Couldn't load this reading. Please try again.
            </p>
          )}
          {reading === null && (
            <p className="mt-4">
              There's no reading {date === today ? "today" : "on this day"}.
            </p>
          )}
          {reading?.passages.map((passage) => (
            <PassageSection key={passage.reference} {...passage} />
          ))}
          {reading && (
            <Finish
              finished={reading.finished}
              back={back}
              onFinish={async () => {
                await finishReading(id, date)
                setFinished(true)
                add({
                  id: finishedToast,
                  title: "Marked as finished",
                  timeout: undoTime,
                  actionProps: { children: "Undo", onClick: undoFinish },
                })
              }}
            >
              <YourNotes
                planRunId={id}
                date={date}
                initial={reading.reflection}
                hasOthers={reading.hasOthers}
                onUnsavedChange={setHasUnsavedNote}
              />
              {reading.hasOthers && (
                <Link
                  to={`/read/${id}/notes/${date}`}
                  className="mt-6 inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4"
                >
                  Read others' notes
                </Link>
              )}
            </Finish>
          )}
          {hasText && <EsvCopyright />}
        </main>
      </div>
    </div>
  )
}

function PassageSection({ reference, url, text }: Passage) {
  return (
    <section className="mb-10">
      <h1 className="mt-1 mb-6 pr-12 font-heading text-[44px] leading-tight tracking-[-0.025em] md:mb-9 md:text-6xl">
        {reference}
      </h1>
      {text ? (
        <div className="font-heading text-xl leading-relaxed md:text-[21px]">
          <PassageText text={text} />
        </div>
      ) : (
        <p className="mb-4">The text can't be shown here right now.</p>
      )}
      <a
        href={url}
        className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4"
      >
        {text ? "Open on ESV.org" : "Read it on ESV.org"}
      </a>
    </section>
  )
}

function Finish({
  finished,
  back,
  onFinish,
  children,
}: {
  finished: boolean
  back: { to: string; name: string }
  onFinish: () => Promise<void>
  /** Shown once the reading is finished. */
  children: React.ReactNode
}) {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function finish() {
    setFailed(false)
    setPending(true)
    try {
      await onFinish()
    } catch {
      setFailed(true)
    }
    setPending(false)
  }

  return (
    <div className="mb-10 border-t pt-8">
      {finished ? (
        <>
          {children}
          <Link
            to={back.to}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-10 w-full border-navy text-navy md:w-auto",
            )}
          >
            Back to {back.name}
          </Link>
        </>
      ) : (
        <Button
          onClick={finish}
          disabled={pending}
          focusableWhenDisabled
          className="h-14 w-full md:w-48"
        >
          Finish reading
        </Button>
      )}
      {failed && (
        <p role="alert" className="mt-4">
          Couldn't save that you've finished. Please try again.
        </p>
      )}
    </div>
  )
}

/** Marks the page like the ribbon of a Bible. */
function Ribbon() {
  return (
    <div
      aria-hidden="true"
      className="absolute -top-2 right-0 h-33 w-6.5 border-ribbon-shade border-r-[7px] bg-ribbon [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%-12px),0_100%)] md:-top-5 md:h-49 md:w-8"
    />
  )
}

// Crossway's terms require this wording: https://api.esv.org/
function EsvCopyright() {
  return (
    <p className="text-muted-foreground text-sm">
      Scripture quotations are from the ESV® Bible (The Holy Bible, English
      Standard Version®), © 2001 by Crossway, a publishing ministry of Good News
      Publishers. Used by permission. All rights reserved. The ESV text may not
      be quoted in any publication made available to the public by a Creative
      Commons license. The ESV may not be translated into any other language.
      Users may not copy or download more than 500 verses of the ESV Bible or
      more than one half of any book of the ESV Bible.
    </p>
  )
}
