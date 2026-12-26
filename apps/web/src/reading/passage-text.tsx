/**
 * Shows text from the ESV API, which separates paragraphs with a blank line,
 * indents poetry with spaces and marks verses like "[3]".
 */
export function PassageText({ text }: { text: string }) {
  let offset = 0
  return text.split(/\n\s*?\n/).map((paragraph) => {
    const key = offset
    offset += paragraph.length
    // Splitting on a captured group puts verse numbers at the odd positions.
    const pieces = paragraph.split(/\[(\d+)\] ?/)
    return (
      <p key={key} className="mb-4 whitespace-pre-wrap">
        {pieces.map((piece, index) =>
          index % 2 === 1 ? (
            <sup
              key={`verse ${piece}`}
              className="mr-0.5 text-[13px] text-muted-foreground leading-none"
            >
              {piece}
            </sup>
          ) : (
            piece
          ),
        )}
      </p>
    )
  })
}
