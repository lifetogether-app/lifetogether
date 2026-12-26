import { expect, it } from "vitest"
import { formatReference, type Passage } from "./reference.ts"

const passage = (
  book: string,
  bookChapters: number,
  [startChapter, startVerse]: [number, number | null],
  [endChapter, endVerse]: [number, number | null],
): Passage => ({
  book,
  bookChapters,
  startChapter,
  startVerse,
  endChapter,
  endVerse,
})

it.each([
  ["Matthew 3", passage("Matthew", 28, [3, null], [3, null])],
  ["Genesis 1–2", passage("Genesis", 50, [1, null], [2, null])],
  ["Isaiah 52:13–53:12", passage("Isaiah", 66, [52, 13], [53, 12])],
  ["John 3:16–18", passage("John", 21, [3, 16], [3, 18])],
  ["John 11:35", passage("John", 21, [11, 35], [11, 35])],
  ["John 3:16–end", passage("John", 21, [3, 16], [3, null])],
  ["John 3:1–8", passage("John", 21, [3, null], [3, 8])],
  ["Jude", passage("Jude", 1, [1, null], [1, null])],
  ["Jude 3–4", passage("Jude", 1, [1, 3], [1, 4])],
])("writes %s", (expected, input) => {
  expect(formatReference(input)).toBe(expected)
})
