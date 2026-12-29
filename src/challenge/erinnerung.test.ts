import { expect, it } from "vitest"
import { dateiname, googleLink, kalender, ZEITEN } from "./erinnerung"

it("bietet Uhrzeiten von früh bis spät im Halbstundentakt", () => {
  expect(ZEITEN[0]).toBe("05:00")
  expect(ZEITEN).toContain("18:30")
  expect(ZEITEN.at(-1)).toBe("22:30")
})

it("baut einen täglichen Termin mit Hinweis zur Startzeit, von Januar bis Dezember", () => {
  const t = kalender("18:30")
  expect(t).toMatch(/^BEGIN:VCALENDAR\r\n/)
  expect(t).toMatch(/END:VCALENDAR\r\n$/)
  // Ohne Zeitzone gilt die Uhrzeit des Handys, auch im Urlaub und nach der Zeitumstellung.
  expect(t).toContain("\r\nDTSTART:20270101T183000\r\n")
  expect(t).toContain("\r\nRRULE:FREQ=DAILY;UNTIL=20271231T235959\r\n")
  expect(t).toContain("\r\nTRIGGER:PT0M\r\n")
  expect(t).toContain("https://onemore-challenge.github.io/")
  for (const zeile of t.split("\r\n")) expect(new TextEncoder().encode(zeile).length).toBeLessThanOrEqual(75)
})

it("gibt jeder Uhrzeit eine eigene Datei und Kennung", () => {
  expect(dateiname("18:30")).toBe("erinnerung/18-30.ics")
  expect(new Set(ZEITEN.map((z) => kalender(z).match(/UID:.*/)![0])).size).toBe(ZEITEN.length)
})

it("füllt den Termin im Google Kalender vor, ohne etwas über die Person zu verraten", () => {
  const u = new URL(googleLink("07:00"))
  expect(u.origin).toBe("https://calendar.google.com")
  expect(u.searchParams.get("dates")).toBe("20270101T070000/20270101T071000")
  expect(u.searchParams.get("recur")).toBe("RRULE:FREQ=DAILY;UNTIL=20271231T235959")
  expect([...u.searchParams.keys()].sort()).toEqual(["action", "dates", "details", "recur", "text"])
})
