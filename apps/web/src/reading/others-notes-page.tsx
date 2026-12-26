import { useQuery } from "@tanstack/react-query"
import { Navigate, useParams } from "react-router"
import { BackLink } from "@/components/back-link"
import { PageTitle } from "@/components/page-title"
import { sharedReflectionsQuery } from "@/lib/queries"
import { useToday } from "@/lib/use-today"

/** What others have shared about one day's reading. */
export function OthersNotesPage() {
  const { id = "", date = "" } = useParams()
  const today = useToday()
  const {
    data: shared,
    isLoadingError,
    error,
  } = useQuery(sharedReflectionsQuery(id, date))

  // They haven't finished the reading yet.
  if (error?.status === 404) return <Navigate to={`/read/${id}`} replace />

  return (
    <div className="min-h-dvh bg-card px-6 pt-2 pb-12 md:pt-5 md:pb-20">
      <div className="mx-auto max-w-160">
        {/* The reading page only opens today's reading. */}
        {shared && date === today ? (
          <BackLink to={`/read/${id}`}>{shared.references.join(", ")}</BackLink>
        ) : (
          <BackLink to="/">Home</BackLink>
        )}
        <main className="mt-5 md:mt-8">
          <PageTitle>Others' notes</PageTitle>
          {isLoadingError && (
            <p role="alert" className="mt-4">
              Couldn't load their notes. Please try again.
            </p>
          )}
          {shared?.reflections.length === 0 && (
            <p className="mt-4">Nobody else has shared a note yet.</p>
          )}
          <ul className="mt-7 space-y-9">
            {shared?.reflections.map(({ id, author, body }) => (
              <li key={id}>
                <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed">
                  {body}
                </p>
                <p className="mt-1.5 text-muted-foreground">{author}</p>
              </li>
            ))}
          </ul>
        </main>
      </div>
    </div>
  )
}
