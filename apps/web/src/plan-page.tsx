import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { BackLink } from "@/back-link"
import { buttonVariants } from "@/components/ui/button"
import { getPlan, type PlanDetails } from "@/lib/api"
import { cn } from "@/lib/utils"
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
      <BackLink to="/plans">Plans</BackLink>
      {failed && (
        <p role="alert" className="mt-4">
          Couldn't load this plan. Please try again.
        </p>
      )}
      {plan && <Details {...plan} />}
    </>
  )
}

function Details({ id, name, days, description, sections }: PlanDetails) {
  return (
    <article className="mt-3 grid grid-cols-[auto_1fr] items-end gap-x-5 gap-y-6 md:mt-6 md:grid-rows-[auto_1fr] md:items-start md:gap-x-16">
      <div className="md:row-span-2">
        <PlanCover name={name} className="w-29 md:w-60" />
      </div>
      <div className="md:col-start-2">
        <h1 className="font-heading text-[34px] leading-tight tracking-[-0.025em] md:text-6xl">
          {name}
        </h1>
        <p className="mt-2 text-muted-foreground">{days} readings</p>
      </div>
      <div className="col-span-2 md:col-span-1 md:col-start-2">
        <p className="max-w-xl text-[17px] leading-relaxed">{description}</p>
        <Link
          to={`/plans/${id}/start`}
          className={cn(buttonVariants(), "mt-6 w-full md:w-auto")}
        >
          Start plan
        </Link>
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
