import { Field } from "@base-ui/react/field"

/** An input with its label above it. */
export function TextField({
  label,
  className,
  ...props
}: Omit<Field.Control.Props, "className"> & {
  label: string
  className?: string
}) {
  return (
    <Field.Root className={className}>
      <Field.Label className="font-semibold">{label}</Field.Label>
      <Field.Control
        className="mt-2 h-12.5 w-full rounded-[10px] border border-field bg-card px-3.5 text-[17px] outline-ring focus-visible:outline-3 focus-visible:outline-offset-2"
        {...props}
      />
    </Field.Root>
  )
}
