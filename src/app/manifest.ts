import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BlinkDrop",
    short_name: "BlinkDrop",
    description: "Direct P2P and encrypted global file, code and Markdown sharing.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    background_color: "#09090B",
    theme_color: "#09090B",
    orientation: "portrait",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Nearby P2P",
        short_name: "Nearby",
        url: "/nearby?source=shortcut",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      { name: "Drop Files", short_name: "Drop", url: "/?source=shortcut" },
      { name: "Code Snippet", short_name: "Code", url: "/code-snippets?source=shortcut" },
      { name: "Decrypt Drop", short_name: "Open", url: "/open?source=shortcut" },
    ],
    share_target: {
      action: "/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "title",
        text: "text",
        url: "url",
        files: [{ name: "files", accept: ["*/*"] }],
      },
    },
  };
}
