import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { getPlan, type PlanDetails } from "@/lib/api"
import { PlanCover } from "@/plan-cover"

export function PlanPage() {
  const { id = "" } = useParams()
  const [plan, setPlan] = useState<PlanDetails>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getPlan(id).then(setPlan, () => setFailed(true))
  }, [id])

  return (
    <>
      <Link
        to="/"
        className="-ml-1 inline-flex min-h-11 items-center gap-1.5 font-medium text-navy"
      >
        <BackArrow />
        Plans
      </Link>
      {failed && (
        <p role="alert" className="mt-4">
          Couldn't load this plan. Please try again.
        </p>
      )}
      {plan && <Details {...plan} />}
    </>
  )
}

function Details({ name, days, description, sections }: PlanDetails) {
  return (
    <article className="mt-3 grid grid-cols-[auto_1fr] items-end gap-x-5 gap-y-6 md:mt-6 md:grid-rows-[auto_1fr] md:items-start md:gap-x-16">
      <div className="md:row-span-2">
        <PlanCover name={name} size="large" />
      </div>
      <div className="md:col-start-2">
        <h1 className="font-heading text-[34px] leading-tight tracking-[-0.025em] md:text-6xl">
          {name}
        </h1>
        <p className="mt-2 text-muted-foreground">{days} readings</p>
      </div>
      <div className="col-span-2 md:col-span-1 md:col-start-2">
        <p className="max-w-xl text-[17px] leading-relaxed">{description}</p>
        <h2 className="mt-8 mb-1.5 font-semibold">What you'll read</h2>
        <ul>
          {sections.map(({ name, chapters }) => (
            <li
              key={name}
              className="flex justify-between gap-4 border-b py-3.5"
            >
              {name}
              <span className="text-muted-foreground">
                {chapters} {chapters === 1 ? "chapter" : "chapters"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}

function BackArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="size-5 fill-none stroke-current stroke-[1.7]"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4 6 10l6 6" />
    </svg>
  )
}
