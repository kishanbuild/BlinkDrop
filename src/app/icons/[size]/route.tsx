import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ size: string }> },
) {
  const { size: name } = await context.params;
  const dimension = name.includes("192") ? 192 : 512;
  const maskable = name.includes("maskable");
  const markSize = Math.round(dimension * (maskable ? 0.56 : 0.68));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#09090B",
        }}
      >
        <svg width={markSize} height={markSize} viewBox="0 0 32 32" fill="none">
          <path
            d="M16 2.6C16 2.6 5.6 13.6 5.6 19.9C5.6 25.7 10.25 30.3 16 30.3C21.75 30.3 26.4 25.7 26.4 19.9C26.4 13.6 16 2.6 16 2.6Z"
            fill="#F4F4F5"
          />
          <path
            d="M17.2 12.1L11.7 19.7H15.9L14.8 25.4L20.3 17.8H16.1L17.2 12.1Z"
            fill="#10B981"
          />
        </svg>
      </div>
    ),
    { width: dimension, height: dimension },
  );
}
