import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { loadEnv } from "vite"
import { defineConfig } from "vitest/config"

const repoRoot = fileURLToPath(new URL("../..", import.meta.url))

export default defineConfig(({ mode }) => {
  // Only the API's port is read from .env, never its secrets.
  const { PORT = "3000" } = loadEnv(mode, repoRoot, "PORT")

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    server: {
      // Google sends people back to this exact port.
      strictPort: true,
      // Serving the API from the same address keeps login cookies first-party.
      proxy: { "/api": `http://localhost:${PORT}` },
    },
    test: {
      environment: "jsdom",
      include: ["src/**/*.test.{ts,tsx}"],
    },
  }
})
