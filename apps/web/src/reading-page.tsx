import { useEffect, useState } from "react"
import { useParams } from "react-router"
import { BackLink } from "@/back-link"
import { getReading, type Passage } from "@/lib/api"
import { formatDate } from "@/lib/dates"
import { useToday } from "@/lib/use-today"
import { PassageText } from "@/passage-text"

export function ReadingPage() {
  const { id = "" } = useParams()
  const today = useToday()
  const [passages, setPassages] = useState<Passage[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
    setPassages(undefined)
    getReading(id, today).then(
      (reading) => setPassages(reading?.passages ?? []),
      () => setFailed(true),
    )
  }, [id, today])

  const hasText = passages?.some(({ text }) => text)

  return (
    <div className="min-h-dvh bg-card px-6 pt-2 pb-12 md:pt-5 md:pb-20">
      <div className="relative mx-auto max-w-160">
        <Ribbon />
        <BackLink to="/">Your plans</BackLink>
        <main className="mt-5 md:mt-8">
          <p className="text-muted-foreground md:text-[17px]">
            {formatDate(today)}
            {hasText && " · ESV"}
          </p>
          {failed && (
            <p role="alert" className="mt-4">
              Couldn't load today's reading. Please try again.
            </p>
          )}
          {passages?.length === 0 && (
            <p className="mt-4">There's no reading today.</p>
          )}
          {passages?.map((passage) => (
            <PassageSection key={passage.reference} {...passage} />
          ))}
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
