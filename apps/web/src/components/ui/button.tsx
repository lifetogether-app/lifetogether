import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const variants = cva(
  // Base UI sets data-disabled, even on a button that can still be focused.
  "inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-[10px] font-semibold text-[17px] outline-ring transition-colors focus-visible:outline-3 focus-visible:outline-offset-3 active:translate-y-px data-disabled:pointer-events-none data-disabled:opacity-60",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline:
          "border-[1.5px] border-primary text-primary hover:bg-primary/8",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        link: "font-medium text-primary underline underline-offset-4",
        ghost: "hover:bg-primary/8",
      },
      size: {
        default: "h-12.5 px-7",
        sm: "h-11 px-5",
        icon: "size-11",
      },
    },
    compoundVariants: [{ variant: "link", className: "h-11 px-0" }],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

/** The same styles for something else, such as a link. */
const buttonVariants = (props?: Parameters<typeof variants>[0]) =>
  cn(variants(props))

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof variants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  )
}

export { Button, buttonVariants }
