import { defineConfig } from "vite";

// GitHub Pages serves this repository below its case-sensitive project path.
// Use the same base in development, preview and production checks.
export default defineConfig({
  base: "/Projet-zero/",
  build: {
    rolldownOptions: {
      input: [
        "index.html",
        "episode-1.html",
        "episode-2.html",
        "episode-3.html",
        "episode-4.html",
        "episode-5.html",
        "episode-6.html",
        "episode-7.html",
        "modeles.html",
      ],
    },
  },
});
