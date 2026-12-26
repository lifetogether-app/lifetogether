import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { BackLink } from "@/back-link"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  finishReading,
  getReading,
  type Passage,
  type Reading,
} from "@/lib/api"
import { formatDate } from "@/lib/dates"
import { useToday } from "@/lib/use-today"
import { cn } from "@/lib/utils"
import { OthersNotes } from "@/others-notes"
import { PassageText } from "@/passage-text"
import { YourNotes } from "@/your-notes"

export function ReadingPage() {
  const { id = "" } = useParams()
  const today = useToday()
  const [date, setDate] = useState(today)
  const [hasUnsavedNote, setHasUnsavedNote] = useState(false)
  // Moving on to a new day would throw away a note that isn't saved yet.
  if (date !== today && !hasUnsavedNote) setDate(today)

  // Null on a day without a reading.
  const [reading, setReading] = useState<Reading | null>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
    setReading(undefined)
    getReading(id, date).then(setReading, () => setFailed(true))
  }, [id, date])

  const hasText = reading?.passages.some(({ text }) => text)

  return (
    <div className="min-h-dvh bg-card px-6 pt-2 pb-12 md:pt-5 md:pb-20">
      <div className="relative mx-auto max-w-160">
        <Ribbon />
        <BackLink to="/">Home</BackLink>
        <main className="mt-5 md:mt-8">
          <p className="text-muted-foreground md:text-[17px]">
            {formatDate(date)}
            {hasText && " · ESV"}
          </p>
          {failed && (
            <p role="alert" className="mt-4">
              Couldn't load today's reading. Please try again.
            </p>
          )}
          {reading === null && (
            <p className="mt-4">There's no reading today.</p>
          )}
          {reading?.passages.map((passage) => (
            <PassageSection key={passage.reference} {...passage} />
          ))}
          {reading && (
            <Finish
              finished={reading.finished}
              onFinish={async () => {
                await finishReading(id, date)
                // Leaves the page alone if it has moved on to another day.
                setReading((current) =>
                  current === reading
                    ? { ...reading, finished: true }
                    : current,
                )
              }}
            >
              <YourNotes
                planRunId={id}
                date={date}
                initial={reading.reflections}
                hasOthers={reading.hasOthers}
                onUnsavedChange={setHasUnsavedNote}
              />
              {reading.hasOthers && <OthersNotes planRunId={id} date={date} />}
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
  onFinish,
  children,
}: {
  finished: boolean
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
          <p role="status">You've finished today's reading.</p>
          {children}
          <Link
            to="/"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-10 w-full border-navy text-navy md:w-auto",
            )}
          >
            Back to Home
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
