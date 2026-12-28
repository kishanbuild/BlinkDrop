import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: "#09090B",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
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
    size,
  );
}
