export type EsvClient = {
  /** A passage's text, or null when it cannot be had right now. */
  getPassageText(reference: string): Promise<string | null>
}

// Crossway's terms: https://api.esv.org/
const options = {
  "include-passage-references": "false",
  "include-footnotes": "false",
  "include-headings": "false",
  // Leaves out the "(ESV)" at the end. The terms ask for it with each
  // quotation, so the reading page shows it above the text.
  "include-short-copyright": "false",
  "indent-paragraphs": "0",
  "indent-declares": "4",
  "indent-psalm-doxology": "4",
}

/** Without a key there is no text, and the app links to ESV.org instead. */
export function createEsvClient(apiKey: string | undefined): EsvClient {
  return {
    async getPassageText(reference) {
      if (!apiKey) return null
      const query = new URLSearchParams({
        q: reference.replace("–", "-"),
        ...options,
      })
      try {
        const res = await fetch(
          `https://api.esv.org/v3/passage/text/?${query}`,
          {
            headers: { Authorization: `Token ${apiKey}` },
            signal: AbortSignal.timeout(5000),
          },
        )
        if (!res.ok) throw new Error(`ESV API answered ${res.status}`)
        const { passages } = (await res.json()) as { passages?: string[] }
        if (!passages?.[0]) throw new Error("ESV API sent no passage")
        return passages[0].trim()
      } catch (error) {
        console.error(`Could not fetch ${reference}`, error)
        return null
      }
    },
  }
}

export const esvUrl = (reference: string) =>
  `https://www.esv.org/${encodeURIComponent(reference.replace("–", "-")).replaceAll("%20", "+")}/`
