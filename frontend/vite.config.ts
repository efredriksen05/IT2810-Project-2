import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/project2/" : "/",
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],

  // Puts the larger libraries in their own files. They still load with the
  // start page, but in parallel, and the browser can keep them cached when only
  // the app code changes. It also keeps every file under Vite's 500 kB warning.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
            {
              name: "apollo",
              test: /node_modules[\\/](@apollo|graphql|@wry|optimism|rxjs)[\\/]/,
            },
            {
              name: "react-select",
              test: /node_modules[\\/](react-select|@emotion|@floating-ui)[\\/]/,
            },
          ],
        },
      },
    },
  },

  server: {
    proxy: {
      "/graphql": {
        target: "http://127.0.0.1:3001",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/graphql/, ""),
      },
    },
  },
}));
