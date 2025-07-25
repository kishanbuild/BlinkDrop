import React from "react";
import { Share2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface InteractiveHoverButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

export const InteractiveHoverButton = React.forwardRef<
  HTMLButtonElement,
  InteractiveHoverButtonProps
>(({ children, className, loading = false, ...props }, ref) => {
  return (
    <button
      ref={ref}
      disabled={loading}
      className={cn(
        "group relative w-auto cursor-pointer overflow-hidden rounded-full border bg-blue-500 hover:bg-blue-600 text-white p-2 px-6 text-center font-semibold disabled:opacity-60 disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    >
      {loading ? (
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Sharing...</span>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-primary transition-all duration-300 group-hover:scale-[100.8]" />
            <span className="inline-block transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0">
              {children}
            </span>
          </div>
          <div className="absolute top-0 z-10 flex h-full w-full translate-x-12 items-center justify-center gap-2 text-blue-600 opacity-0 transition-all duration-300 group-hover:-translate-x-5 group-hover:opacity-100">
            <span>{children}</span>
            <Share2 />
          </div>
        </>
      )}
    </button>
  );
});

InteractiveHoverButton.displayName = "InteractiveHoverButton";
