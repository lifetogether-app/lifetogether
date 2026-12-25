import { expect, it } from "vitest"
import { chaptersBySection } from "./sections.ts"

const genesis = 1
const psalms = 19
const john = 43

it("counts the chapters in each part, in the Bible's order", () => {
  expect(
    chaptersBySection([
      { book: john, startChapter: 1, endChapter: 1 },
      { book: psalms, startChapter: 1, endChapter: 3 },
      { book: genesis, startChapter: 1, endChapter: 2 },
      { book: john, startChapter: 2, endChapter: 2 },
    ]),
  ).toEqual([
    { name: "The Law", chapters: 2 },
    { name: "Poetry and wisdom", chapters: 3 },
    { name: "The Gospels", chapters: 2 },
  ])
})

it("counts a chapter once when it is split or repeated", () => {
  expect(
    chaptersBySection([
      { book: psalms, startChapter: 119, endChapter: 119 },
      { book: psalms, startChapter: 119, endChapter: 120 },
    ]),
  ).toEqual([{ name: "Poetry and wisdom", chapters: 2 }])
})
