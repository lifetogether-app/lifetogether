import { type FormEvent, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { BackLink } from "@/back-link"
import { Button } from "@/components/ui/button"
import { getPlan, type PlanDetails, startPlan } from "@/lib/api"
import { finishDate, formatFullDate, localDate } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { PageTitle } from "@/page-title"

const weekdays = [
  { value: 1, name: "Monday" },
  { value: 2, name: "Tuesday" },
  { value: 3, name: "Wednesday" },
  { value: 4, name: "Thursday" },
  { value: 5, name: "Friday" },
  { value: 6, name: "Saturday" },
  { value: 0, name: "Sunday" },
]

/** Where someone chooses when to read a plan, and starts it. */
export function StartPlan() {
  const { id = "" } = useParams()
  const [plan, setPlan] = useState<PlanDetails>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getPlan(id).then(setPlan, () => setFailed(true))
  }, [id])

  if (failed) {
    return <p role="alert">Couldn't load this plan. Please try again.</p>
  }
  if (!plan) return null
  return (
    <div className="mx-auto max-w-120">
      <BackLink to={`/plans/${plan.id}`}>{plan.name}</BackLink>
      <div className="mt-2">
        <PageTitle>Choose your dates</PageTitle>
      </div>
      <DatesForm plan={plan} />
    </div>
  )
}

function DatesForm({ plan }: { plan: PlanDetails }) {
  const navigate = useNavigate()
  const [startDate, setStartDate] = useState(localDate)
  const [days, setDays] = useState([1, 2, 3, 4, 5])
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const finish = finishDate(startDate, days, plan.days)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setFailed(false)
    setPending(true)
    try {
      await startPlan({ planId: plan.id, startDate, weekdays: days })
      navigate("/")
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  const toggle = (day: number) =>
    setDays((current) =>
      current.includes(day)
        ? current.filter((other) => other !== day)
        : [...current, day],
    )

  return (
    <form onSubmit={submit} className="mt-6">
      <label htmlFor="start-date" className="font-semibold">
        Start date
      </label>
      <input
        id="start-date"
        type="date"
        required
        min="2000-01-01"
        max="2100-01-01"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        className="mt-2 h-12.5 w-full rounded-[10px] border border-field bg-card px-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <fieldset className="mt-7">
        <legend className="font-semibold">Reading days</legend>
        <div className="mt-2 grid grid-cols-7 gap-1.5">
          {weekdays.map(({ value, name }) => (
            <button
              key={value}
              type="button"
              aria-label={name}
              aria-pressed={days.includes(value)}
              onClick={() => toggle(value)}
              className={cn(
                "h-12 cursor-pointer rounded-[10px] border font-medium text-[15px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                days.includes(value)
                  ? "border-navy bg-navy text-white"
                  : "border-field bg-card",
              )}
            >
              {name.slice(0, 3)}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="mt-7 text-muted-foreground" aria-live="polite">
        {finish ? (
          <>
            You'll finish on{" "}
            <span className="font-medium text-foreground">
              {formatFullDate(finish)}
            </span>
            .
          </>
        ) : (
          "Choose a start date and at least one reading day."
        )}
      </p>
      <Button
        type="submit"
        disabled={!finish || pending}
        className="mt-6 w-full"
      >
        Start plan
      </Button>
      {failed && (
        <p role="alert" className="mt-4">
          Couldn't start the plan. Please try again.
        </p>
      )}
    </form>
  )
}
