import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tejendra Dharikar — Fullstack Developer",
    short_name: "Tejendra Dharikar",
    description:
      "Portfolio of Tejendra Dharikar, a fullstack developer specializing in Next.js, Express.js, Prisma, and PostgreSQL.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0b12",
    theme_color: "#4338ca",
    icons: [
      { src: "/icon", sizes: "32x32", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
