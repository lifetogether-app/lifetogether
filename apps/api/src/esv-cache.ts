import type { EsvClient } from "./esv.ts"

const maxVerses = 500

/**
 * Remembers recent passages in memory, so that opening one again does not call
 * the ESV API.
 *
 * Crossway lets an app store up to 500 verses and at most half of any book
 * (https://api.esv.org/). So only the latest passage from each book is kept, and
 * nothing when the passage is a whole book, such as Jude.
 */
export function cachePassages(esv: EsvClient): EsvClient {
  // By book, oldest first.
  const cache = new Map<string, { reference: string; text: string }>()

  return {
    async getPassageText(reference) {
      // "1 John" from "1 John 2". A whole book, such as "Jude", has no chapter.
      const book = reference.match(/^(.+) \d/)?.[1]
      if (!book) return esv.getPassageText(reference)

      const cached = cache.get(book)
      if (cached?.reference === reference) return cached.text

      const text = await esv.getPassageText(reference)
      if (text) {
        cache.delete(book)
        cache.set(book, { reference, text })
        removeOldest(cache)
      }
      return text
    },
  }
}

function removeOldest(cache: Map<string, { text: string }>) {
  let verses = 0
  for (const [book, { text }] of [...cache].reverse()) {
    verses += text.match(/\[\d+\]/g)?.length ?? 0
    if (verses > maxVerses) cache.delete(book)
  }
}
