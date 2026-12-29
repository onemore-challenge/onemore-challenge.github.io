import { appendFileSync, mkdirSync, writeFileSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import { join } from "node:path"
import type { Plugin } from "vite"
import { pruefeAufnahme } from "./src/zaehlen/aufnahme-daten"

const MAX_BYTES = 20 * 1024 * 1024

/** Liest eine POST-Anfrage bis `maxBytes`; `verarbeite` liefert den Statuscode. */
function empfange(maxBytes: number, verarbeite: (text: string) => number) {
  return (req: IncomingMessage, res: ServerResponse) => {
    const antwort = (status: number) => {
      res.statusCode = status
      res.end()
    }
    if (req.method !== "POST") return antwort(405)
    const teile: Buffer[] = []
    let groesse = 0
    req.on("data", (teil: Buffer) => {
      groesse += teil.length
      if (groesse <= maxBytes) teile.push(teil)
      else teile.length = 0
    })
    req.on("end", () => {
      if (groesse > maxBytes) return antwort(413)
      antwort(verarbeite(Buffer.concat(teile).toString("utf8")))
    })
  }
}

/** Nimmt eine Testaufnahme entgegen. Der Dateiname entsteht nur hier, nie aus der Anfrage. */
export function empfangeAufnahme(ordner: string, maxBytes = MAX_BYTES) {
  return empfange(maxBytes, (text) => {
    let aufnahme
    try {
      aufnahme = pruefeAufnahme(JSON.parse(text))
    } catch {
      aufnahme = null
    }
    if (!aufnahme) return 400
    mkdirSync(ordner, { recursive: true })
    const name = new Date().toISOString().replace(/[:.]/g, "-")
    writeFileSync(join(ordner, `${name}.json`), JSON.stringify(aufnahme))
    return 204
  })
}

/** Zustandsmeldungen vom Handy, eine Zeile je Meldung. */
export function empfangeDiagnose(ordner: string) {
  return empfange(8000, (text) => {
    mkdirSync(ordner, { recursive: true })
    const zeile = text.replace(/[\r\n]+/g, " ")
    appendFileSync(join(ordner, "diagnose.log"), `${new Date().toISOString()} ${zeile}\n`)
    return 204
  })
}

/** Nur im Entwicklungsserver, nie in der fertigen App. */
export function aufnahmePlugin(): Plugin {
  return {
    name: "testaufnahmen",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__aufnahme", empfangeAufnahme("aufnahmen"))
      server.middlewares.use("/__diagnose", empfangeDiagnose("aufnahmen"))
    },
  }
}
