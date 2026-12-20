import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tilawa — Read, Listen, Reflect",
    short_name: "Tilawa",
    description: "A welcoming Quran experience for reading, listening, reflection and memorization.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F7F3ED",
    theme_color: "#F7F3ED",
  };
}
