import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #818cf8, #4338ca)",
          color: "#fff",
          fontSize: 16,
          fontWeight: 700,
          borderRadius: 8,
        }}
      >
        TD
      </div>
    ),
    { ...size },
  );
}
