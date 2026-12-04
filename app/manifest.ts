import type { MetadataRoute } from "next";

/**
 * Lets renta.lk be added to the Home Screen and open like an app (full
 * screen, own icon). On iPhone that is also what allows push notifications.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "renta.lk — rent anything in Sri Lanka",
    short_name: "renta.lk",
    description: "Rent vehicles, camping gear, BBQ machines, speakers, cameras and more from local owners in Sri Lanka.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "en-LK",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
