import { execSync } from "node:child_process"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import basicSsl from "@vitejs/plugin-basic-ssl"
import { aufnahmePlugin } from "./vite-aufnahme"
import { erinnerungPlugin } from "./vite-erinnerung"

// Steht im Feedback, damit klar ist, mit welcher Version ein Fehler auftrat.
try {
  process.env.VITE_VERSION = execSync("git log -1 --format=%cs_%h", { encoding: "utf8" }).trim().replace("_", " ")
} catch {
  // ohne Git, zum Beispiel aus einer ZIP-Datei
}

export default defineConfig(({ mode }) => ({
  base: "/",
  // Modus „handy“: https im eigenen WLAN, sonst gibt das Handy die Kamera nicht frei.
  plugins: [react(), aufnahmePlugin(), erinnerungPlugin(), mode === "handy" && basicSsl()],
}))
