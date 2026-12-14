import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EconoRank — Global Economic & Market Cap Rankings",
    short_name: "EconoRank",
    description:
      "Explore IMF WEO GDP, GDP per capita, PPP rankings, live global company market caps, and country comparisons in 78 languages.",
    start_url: "/",
    display: "standalone",
    background_color: "#F3F7F6",
    theme_color: "#073735",
    icons: [
      {
        src: "/icon.svg?v=4",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/econorank-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/econorank-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
