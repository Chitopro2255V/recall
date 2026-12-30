import { cn } from "cn";

/** A ruled index card: header, red line, text sitting on blue rules. */
export function IndexCard({
  label,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & { label: string; children: string }) {
  return (
    <div
      className={cn("flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm", className)}
      {...props}
    >
      <div className="shrink-0 border-b-2 border-margin-line/70 px-5 pt-3 pb-1.5 text-sm text-muted-foreground sm:px-7">
        {label}
      </div>
      <p className="ruled flex-1 overflow-y-auto px-5 pb-4 text-lg leading-8 break-words whitespace-pre-line sm:px-7 sm:text-xl sm:leading-8">
        {children}
      </p>
    </div>
  );
}
