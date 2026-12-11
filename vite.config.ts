import { loadEnv, type Plugin } from "vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

function loadLocalServerEnv(): Plugin {
  return {
    name: "estuda:load-local-server-env",
    apply: "serve",
    config(_, { mode }) {
      if (mode === "test") return;
      const env = loadEnv(mode, process.cwd(), "");
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) {
          process.env[key] = value;
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    loadLocalServerEnv(),
    tailwindcss(),
    tsConfigPaths(),
    tanstackStart({
      // src/server.ts wraps the TanStack Start server entry (error normalization).
      server: { entry: "server" },
    }),
    react(),
    nitro({ preset: "vercel" }),
  ],
  resolve: {
    dedupe: ["react", "react-dom"],
  },
});
