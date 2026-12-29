import { describe, expect, it } from "vitest"
import { eintragen, entfernen, gedrueckt, kiloText, ladeGewicht, leseKg, meinGewicht, vergleich } from "./gewicht"

const a = { datum: "2027-01-01", kg: 80 }
const b = { datum: "2027-01-03", kg: 70 }

describe("gedrueckt", () => {
  it("rechnet mit zwei Dritteln des Körpergewichts", () => expect(gedrueckt({ "2027-01-01": 10 }, [{ ...a, kg: 75 }])).toBe(500))
  it("nimmt für jeden Tag das Gewicht, das damals galt", () =>
    // 1 × 80 + 2 × 80 + 3 × 70 = 450, davon zwei Drittel
    expect(gedrueckt({ "2027-01-01": 1, "2027-01-02": 2, "2027-01-03": 3 }, [a, b])).toBe(300))
  it("rechnet Tage vor dem ersten Wiegen mit dem ersten Gewicht", () => expect(gedrueckt({ "2027-01-01": 3 }, [b])).toBe(140))
  it("ändert mit einem neuen Eintrag frühere Tage nicht", () => {
    const tage = { "2027-01-02": 30 }
    expect(gedrueckt(tage, eintragen([a], "2027-01-05", 60))).toBe(gedrueckt(tage, [a]))
  })
  it("kommt mit einem ganzen Jahr hin", () => {
    const tage = Object.fromEntries(Array.from({ length: 365 }, (_, i) => [new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), i + 1]))
    expect(gedrueckt(tage, [{ ...a, kg: 75 }])).toBe(3_339_750)
  })
  it("sagt ohne Gewicht nichts", () => expect(gedrueckt({ "2027-01-01": 10 }, [])).toBeNull())
})

describe("Einträge", () => {
  it("sortiert nach Tag und ersetzt den Eintrag vom selben Tag", () => {
    expect(eintragen([b], a.datum, 80)).toEqual([a, b])
    expect(eintragen([a, b], a.datum, 81.5)).toEqual([{ ...a, kg: 81.5 }, b])
    expect(entfernen([a, b], a.datum)).toEqual([b])
  })
  it("versteht Komma und Punkt, aber keinen Unsinn", () => {
    expect(leseKg("80,5")).toBe(80.5)
    expect(leseKg(" 80.46 kg")).toBe(80.5)
    for (const x of ["", "abc", "7", "750", "-80", "8 0", "1e2"]) expect(leseKg(x)).toBeNull()
  })
})

describe("Speicher", () => {
  it("liest gültige Einträge und lässt kaputte weg", () => {
    const text = JSON.stringify({ wer: "bert", liste: [b, a, { datum: "gestern", kg: 80 }, { datum: "2027-01-04", kg: "80" }, null] })
    expect(ladeGewicht(text)).toEqual({ wer: "bert", liste: [a, b] })
    for (const x of [null, "{", "[]", "3"]) expect(ladeGewicht(x)).toEqual({ wer: null, liste: [] })
  })
  it("zeigt das Gewicht nur dem Konto, das es eingetragen hat", () => {
    const g = { wer: "bert", liste: [a] }
    expect(meinGewicht(g, "Bert")).toEqual([a])
    expect(meinGewicht(g, "Anna")).toEqual([])
    expect(meinGewicht(g, null)).toEqual([])
    expect(meinGewicht({ wer: null, liste: [a] }, null)).toEqual([a])
  })
})

it("vergleicht mit dem größten passenden Gegenstand", () => {
  expect(vergleich(5)).toBe("")
  expect(vergleich(75)).toBe("etwa eine Waschmaschine")
  expect(vergleich(3300)).toBe("etwa 3 Kleinwagen")
  expect(vergleich(3_339_750)).toBe("etwa eine vollgetankte Mondrakete Saturn V")
})

it("schreibt Kilos mit Punkt und Komma", () => {
  expect(kiloText(3339750)).toBe("3.339.750 kg")
  expect(kiloText(80.5)).toBe("80,5 kg")
})
