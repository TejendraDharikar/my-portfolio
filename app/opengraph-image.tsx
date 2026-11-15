import { ImageResponse } from "next/og";

export const alt = "Tejendra Dharikar — Fullstack Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          padding: "80px",
          background: "linear-gradient(135deg, #0b0b12 0%, #151226 55%, #0b0b12 100%)",
          color: "#fff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            marginBottom: 40,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 64,
              height: 64,
              borderRadius: 18,
              background: "linear-gradient(135deg, #818cf8, #4338ca)",
              color: "#fff",
              fontSize: 26,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            TD
          </div>
          <div style={{ display: "flex", fontSize: 30, letterSpacing: 2, opacity: 0.75 }}>
            TEJENDRA DHARIKAR
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1.1 }}>
          Tejendra Dharikar
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 34,
            marginTop: 24,
            color: "#c7c9e8",
          }}
        >
          Fullstack Developer — Next.js, Express, Prisma
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            marginTop: 40,
            color: "#9391c4",
          }}
        >
          tejendradharikar.com.np
        </div>
      </div>
    ),
    { ...size },
  );
}
