// The usual Protestant groups of books, each with the position of its last book:
// https://www.blueletterbible.org/faq/don_stewart/don_stewart_272.cfm
const sections = [
  { name: "The Law", lastBook: 5 },
  { name: "History", lastBook: 17 },
  { name: "Poetry and wisdom", lastBook: 22 },
  { name: "Major Prophets", lastBook: 27 },
  { name: "Minor Prophets", lastBook: 39 },
  { name: "The Gospels", lastBook: 43 },
  { name: "Acts", lastBook: 44 },
  { name: "Paul's letters", lastBook: 57 },
  { name: "Hebrews to Jude", lastBook: 65 },
  { name: "Revelation", lastBook: 66 },
]

type Passage = {
  /** The book's position in the Bible, from 1 to 66. */
  book: number
  startChapter: number
  endChapter: number
}

/**
 * How many chapters the passages cover in each part of the Bible, in the
 * Bible's order. A chapter counts once, even when it is split or repeated.
 */
export function chaptersBySection(passages: Passage[]) {
  const chapters = new Map<string, Set<string>>()
  for (const { book, startChapter, endChapter } of passages) {
    const section = sections.find(({ lastBook }) => book <= lastBook)
    if (!section) throw new Error(`The Bible has no book ${book}`)

    const covered = chapters.get(section.name) ?? new Set()
    chapters.set(section.name, covered)
    for (let chapter = startChapter; chapter <= endChapter; chapter++) {
      covered.add(`${book}:${chapter}`)
    }
  }
  return sections.flatMap(({ name }) => {
    const covered = chapters.get(name)
    return covered ? [{ name, chapters: covered.size }] : []
  })
}
