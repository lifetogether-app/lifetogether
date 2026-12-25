import { useEffect, useState } from "react"
import { localDate } from "@/lib/dates"

/** Today's date, kept right when the app is reopened on another day. */
export function useToday() {
  const [today, setToday] = useState(localDate)
  useEffect(() => {
    const update = () => setToday(localDate())
    document.addEventListener("visibilitychange", update)
    return () => document.removeEventListener("visibilitychange", update)
  }, [])
  return today
}
