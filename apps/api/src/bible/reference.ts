export type Passage = {
  /** The book's name, such as "1 Corinthians". */
  book: string
  bookChapters: number
  startChapter: number
  startVerse: number | null
  endChapter: number
  endVerse: number | null
}

/** Writes a passage the way people do, such as "Isaiah 52:13–53:12". */
export function formatReference(passage: Passage) {
  const { book, bookChapters, startChapter, startVerse } = passage
  const { endChapter, endVerse } = passage
  const wholeChapters = startVerse === null && endVerse === null

  // A book with one chapter is cited without it: "Jude" and "Jude 3–4".
  if (bookChapters === 1) {
    if (wholeChapters) return book
    return `${book} ${range(startVerse ?? 1, endVerse ?? "end")}`
  }
  if (wholeChapters) return `${book} ${range(startChapter, endChapter)}`

  const start = `${startChapter}:${startVerse ?? 1}`
  const end = endVerse ?? "end"
  return startChapter === endChapter
    ? `${book} ${startChapter}:${range(startVerse ?? 1, end)}`
    : `${book} ${start}–${endChapter}:${end}`
}

const range = (start: number, end: number | string) =>
  start === end ? `${start}` : `${start}–${end}`
