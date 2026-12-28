export const BLINKDROP_DROP_PATH =
  "M16 2.6C16 2.6 5.6 13.6 5.6 19.9C5.6 25.7 10.25 30.3 16 30.3C21.75 30.3 26.4 25.7 26.4 19.9C26.4 13.6 16 2.6 16 2.6Z";

export const BLINKDROP_BOLT_PATH =
  "M17.2 12.1L11.7 19.7H15.9L14.8 25.4L20.3 17.8H16.1L17.2 12.1Z";

export function BlinkDropMark({
  size = 28,
  className = "",
  monochrome = false,
}: {
  size?: number;
  className?: string;
  monochrome?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`group/mark shrink-0 ${className}`}
      aria-hidden="true"
    >
      {monochrome ? (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d={`${BLINKDROP_DROP_PATH} ${BLINKDROP_BOLT_PATH}`}
          fill="currentColor"
        />
      ) : (
        <>
          <path d={BLINKDROP_DROP_PATH} fill="currentColor" />
          <path
            d={BLINKDROP_BOLT_PATH}
            fill="var(--success, #10b981)"
            className="transition-opacity duration-150 group-hover/mark:opacity-85"
          />
        </>
      )}
    </svg>
  );
}
