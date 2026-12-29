import type { Datum } from "./tage"

export type Eintrag = { datum: Datum; kg: number }
/** Bleibt nur in diesem Browser. „wer“ ist der Benutzername, damit niemand sonst es hier sieht. */
export type Gewicht = { wer: string | null; liste: Eintrag[] }

export const KEIN_GEWICHT: Gewicht = { wer: null, liste: [] }

/**
 * So viel vom Körpergewicht liegt beim Liegestütz auf den Händen. Gemessen wurden 64 % (Ebben u. a. 2011)
 * und 69 bis 75 % (Suprak u. a. 2011), je nach Haltung.
 */
const ANTEIL = 2 / 3

const schluessel = (name: string | null) => name?.toLowerCase() ?? null
export const gehoert = (liste: Eintrag[], name: string | null): Gewicht => ({ wer: schluessel(name), liste })
export const meinGewicht = (g: Gewicht, name: string | null) => (g.wer === schluessel(name) ? g.liste : [])

export const entfernen = (liste: Eintrag[], datum: Datum) => liste.filter((e) => e.datum !== datum)
export const eintragen = (liste: Eintrag[], datum: Datum, kg: number) =>
  [...entfernen(liste, datum), { datum, kg }].sort((a, b) => (a.datum < b.datum ? -1 : 1))

/** Auf 100 g gerundet, sonst null. */
export function leseKg(text: string) {
  const t = text.trim().replace(/\s*kg$/i, "").replace(",", ".")
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const kg = Math.round(Number(t) * 10) / 10
  return kg >= 30 && kg <= 300 ? kg : null
}

/** Vor dem ersten Wiegen gilt das erste Gewicht. */
const kgAm = (liste: Eintrag[], datum: Datum) => ([...liste].reverse().find((e) => e.datum <= datum) ?? liste[0]).kg

export function gedrueckt(tage: Record<Datum, number>, liste: Eintrag[]) {
  if (!liste.length) return null
  return Math.round(Object.entries(tage).reduce((s, [d, n]) => s + n * kgAm(liste, d), 0) * ANTEIL)
}

/** Grobe Werte, vom leichtesten zum schwersten. */
const DINGE: [kg: number, einer: string, viele: string][] = [
  [15, "ein voller Wasserkasten", "volle Wasserkästen"],
  [70, "eine Waschmaschine", "Waschmaschinen"],
  [230, "ein Klavier", "Klaviere"],
  [1100, "ein Kleinwagen", "Kleinwagen"],
  [5000, "ein Elefant", "Elefanten"],
  [12_000, "ein Linienbus", "Linienbusse"],
  [85_000, "eine Lokomotive", "Lokomotiven"],
  [420_000, "die Raumstation ISS", "Raumstationen"],
  [2_900_000, "eine vollgetankte Mondrakete Saturn V", "vollgetankte Mondraketen Saturn V"],
]

export function vergleich(kg: number) {
  const ding = [...DINGE].reverse().find(([k]) => kg >= k)
  if (!ding) return ""
  const n = Math.round(kg / ding[0])
  return n === 1 ? `etwa ${ding[1]}` : `etwa ${n} ${ding[2]}`
}

export const kiloText = (kg: number) => `${kg.toLocaleString("de-DE")} kg`

export function ladeGewicht(text: string | null): Gewicht {
  try {
    const g = JSON.parse(text ?? "null") as Gewicht | null
    if (g && Array.isArray(g.liste)) {
      const liste = g.liste.filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e?.datum) && typeof e.kg === "number" && e.kg >= 30 && e.kg <= 300)
      return { wer: typeof g.wer === "string" ? g.wer : null, liste: liste.reduce<Eintrag[]>((l, e) => eintragen(l, e.datum, e.kg), []) }
    }
  } catch {
    // kaputte Daten: neu eintragen
  }
  return KEIN_GEWICHT
}
