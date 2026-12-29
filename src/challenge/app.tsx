import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"
import type { Frame } from "../features/rep-counter/domain/types"
import { fremderBrowser } from "../zaehlen/hilfe"
import { BrowserWechsel, Startbildschirm, ZaehlTipps } from "../zaehlen/hilfe-ansicht"
import { TestdatenTeilen } from "../zaehlen/testdaten"
import { ANSAGEN, ladeAnsage, naechsteNr, pauseSeit, uhr, zusammenfassung } from "../zaehlen/satz"
import type { Letzter } from "../zaehlen/satz"
import { erstelleTon } from "../zaehlen/ton"
import type { Ton } from "../zaehlen/ton"
import { Position, Zaehlen } from "../zaehlen/zaehl-seite"
import { abzeichen, level } from "./abzeichen"
import { AbzeichenListe } from "./abzeichen-ansicht"
import { CHALLENGES, istBesser, ladeBest, verbindeBest, wertText } from "./challenges"
import type { Art, Best, BestZeile } from "./challenges"
import { bildInhalt } from "./bild"
import { BildTeilen } from "./bild-ansicht"
import { Challenges } from "./challenges-seite"
import { DatenschutzSeite } from "./datenschutz"
import { ErinnerungWahl } from "./erinnerung-wahl"
import { Einfuehrung } from "./einfuehrung"
import type { GutPerson } from "./gutschrift"
import { GutschriftSeite } from "./gutschrift-seite"
import { hinweis } from "./feedback"
import type { FeedbackAktion, FeedbackStand } from "./feedback"
import { FeedbackSeite, Postfach } from "./feedback-seite"
import { FARBEN, gemerkteFarbe, waehleFarbe } from "./farbe"
import { Feier } from "./feier"
import { gedrueckt, gehoert, KEIN_GEWICHT, ladeGewicht, meinGewicht } from "./gewicht"
import type { Gewicht } from "./gewicht"
import { Kilos, KiloSatz } from "./gewicht-ansicht"
import { gruppeZu } from "./gruppen"
import type { EinladungInfo, MeineGruppe } from "./gruppen"
import { EinladungFrage } from "./gruppen-seite"
import type { GruppenAktion } from "./gruppen-seite"
import { Heute } from "./heute"
import { Jahr } from "./jahr"
import { Kalender } from "./kalender-ansicht"
import { Anmelden, KontoBereich, PasswortSetzen } from "./konto"
import { Kopf, Zahnrad } from "./logo"
import { abgleichen, fehlerText, gruppeAusAdresse, holeBestwerte, holeFeedback, holeGruppen, holeGutschriften, holeTraining, holeWettbewerbe, holeZurufe, istWeg, ladeKonto, rufe, sendeSaetze, starteNeu, verbinde, zurufText } from "./online"
import type { Konto, Zeile, Zurufe } from "./online"
import { Rangliste } from "./rangliste"
import { ladeSaetze, merke, ohneGesendete } from "./saetze"
import type { Satz } from "./saetze"
import { mitOffenen } from "./statistik"
import type { Training } from "./statistik"
import { Statistik } from "./statistik-ansicht"
import { beispiel, datumBerlin, lade, lage, LEER, neuStart, plusEins, stufeGeschafft } from "./tage"
import type { Datum } from "./tage"
import { VerwaltungSeite } from "./verwaltung-seite"
import type { VerwaltungStand } from "./verwaltung-seite"
import { fortschritt, plusTage, zustand } from "./wettbewerbe"
import type { Wettbewerb } from "./wettbewerbe"

const SPEICHER = "liegestuetze-365"
const KONTO = "liegestuetze-365-konto"
const BEST = "liegestuetze-365-best"
const SAETZE = "liegestuetze-365-saetze"
const ANSAGE = "liegestuetze-365-ansage"
const EINFUEHRUNG = "liegestuetze-365-einfuehrung"
const GEWICHT = "liegestuetze-365-gewicht"
const ZURUFE_AUS = "liegestuetze-365-zurufe"
const KEINE_ZURUFE: Zurufe = { bekommen: [], gesendet: {} }
/** Etwa fünf Minuten; danach wird nichts mehr für die Testdaten gemerkt. */
const MAX_BILDER = 6000

/** Nur im Testserver: ?beispiel zeigt Tag 23, ohne etwas zu speichern; =feier die Feier, =aus das Ausscheiden. */
const FRAGE = new URLSearchParams(location.search).get("beispiel")
const BEISPIEL = import.meta.env.DEV && FRAGE !== null
/** Testwerkzeug; fehlt in der fertigen App. */
const Aufnahme = import.meta.env.DEV ? lazy(() => import("../zaehlen/aufnahme")) : null

const BEISPIEL_LISTE: Zeile[] | undefined = BEISPIEL
  ? [["Eisenbert", 23], ["Frau Planke", 23], ["Du", 22], ["Kniefrei", 19], ["Montagsheld", 12]].map(
      ([name, serie]) => ({
        name: String(name),
        gruppe: "januar",
        serie: Number(serie),
        gesamt: Number(serie) * 12,
        tag: name === "Du" ? 14 : serie === 23 ? 23 : 0,
        woche: Number(serie) * 6 - (name === "Du" ? 20 : 0),
        monat: Number(serie) * 12,
        satz: Number(serie) - 4,
        heute: serie === 23,
        ich: name === "Du",
        gut: name === "Frau Planke" ? [14] : [],
        aus: name === "Kniefrei" ? 20 : name === "Montagsheld" ? 13 : null,
      })
    )
  : undefined

const BEISPIEL_BEST: Best = BEISPIEL ? { minute: 31, pausenlos: 38, zeit50: 1124, satz: 18 } : {}
const BEISPIEL_BESTLISTE: BestZeile[] = BEISPIEL
  ? [
      { art: "minute", name: "Eisenbert", wert: 44, ich: false },
      { art: "minute", name: "Du", wert: 31, ich: true },
      { art: "minute", name: "Kniefrei", wert: 27, ich: false },
    ]
  : []
const BEISPIEL_ZURUFE: Zurufe = BEISPIEL
  ? { bekommen: [{ von: "Eisenbert", zuruf: 2 }, { von: "Kniefrei", zuruf: 1 }], gesendet: { "Frau Planke": 3 }, sorten: 8 }
  : KEINE_ZURUFE

const person = (name: string, wert: number, mehr: object = {}) => ({ name, wert, heute: 0, aus: null, wann: null, ich: name === "Du", ...mehr })
const BEISPIEL_WETT: Wettbewerb[] | null = BEISPIEL
  ? (() => {
      const h = datumBerlin()
      const w = { plus: 0, max: null, meins: false, dabei: true, von: "Eisenbert" }
      return [
        { ...w, id: "1", name: "Road to 1K", art: "zuerst", ziel: 1000, start: plusTage(h, -9), ende: plusTage(h, 20), leute: [person("Du", 367), person("Eisenbert", 412), person("Kniefrei", 120)] },
        { ...w, id: "2", name: "Perfect Week", art: "taeglich", ziel: 20, start: plusTage(h, -3), ende: plusTage(h, 3), leute: [person("Du", 3, { heute: 14 }), person("Kniefrei", 1, { aus: 2 })] },
        { ...w, id: "3", name: "Teamwork", art: "gemeinsam", ziel: 10000, start: plusTage(h, 2), ende: plusTage(h, 31), dabei: false, leute: [person("Frau Planke", 0), person("Eisenbert", 0)] },
        { ...w, id: "4", name: "Weekend Warrior", art: "meiste", ziel: 1, start: plusTage(h, -8), ende: plusTage(h, -7), leute: [person("Du", 60), person("Frau Planke", 88)] },
      ] as Wettbewerb[]
    })()
  : null

const BEISPIEL_TRAINING: Training = BEISPIEL
  ? Object.fromEntries(Object.entries(beispiel(datumBerlin()).tage).map(([d, n]) => [d, { saetze: Math.ceil(n / 12), dauer: n * 3 }]))
  : {}

const BEISPIEL_GRUPPEN: MeineGruppe[] | null = BEISPIEL
  ? [
      {
        id: "1", name: "Mittwochsrunde", einladung: "0000-0000-0000-0000", leitung: true,
        leute: [["Du", true], ["Eisenbert", false], ["Kniefrei", false]].map(([name, ich]) => ({ name: String(name), ich: !!ich, leitung: !!ich })),
        rekorde: { satz: { name: "Eisenbert", wert: 19 }, tag: { name: "Eisenbert", wert: 41, datum: "2027-01-17" }, gemeinsam: { wert: 88, datum: "2027-01-17" } },
      },
    ]
  : null

const BEISPIEL_FEEDBACK: FeedbackStand | null = BEISPIEL
  ? {
      postfach: [
        { id: "1", von: "Kniefrei", art: "problem", inhalt: "Bei mir zählt die App manchmal einen Liegestütz doppelt, wenn ich ganz langsam hochkomme.", geraet: "Pixel 9, Android 15, Chrome 131", version: "2026-12-29 abc1234", am: "2027-01-22T17:12:00Z", gelesen: false, antwort: null, erledigt: false },
        { id: "2", von: "Frau Planke", art: "idee", inhalt: "Eine Übersicht für die ganze Woche wäre toll.", geraet: "iPhone, iOS 18.1, Safari", version: "2026-12-29 abc1234", am: "2027-01-21T06:40:00Z", gelesen: true, antwort: "Gute Idee, kommt auf die Liste.", erledigt: false },
      ],
      meine: [{ id: "3", art: "idee", inhalt: "Mehr Töne zur Auswahl.", am: "2027-01-20T18:00:00Z", antwort: "Ist jetzt drin.", neu: true, erledigt: true }],
    }
  : null

const BEISPIEL_GUT: GutPerson[] = BEISPIEL
  ? [
      { name: "Kniefrei", gut: [], offen: [{ datum: "2027-01-20", tag: 20, anzahl: 3, art: "luecke" }] },
      { name: "Frau Planke", gut: [{ datum: "2027-01-14", tag: 14 }], offen: [] },
    ]
  : []

const BEISPIEL_GEWICHT: Gewicht = BEISPIEL && FRAGE !== "ohnegewicht"
  ? { wer: null, liste: [[-22, 80], [-15, 79.2], [-9, 79.6], [-2, 78.1]].map(([t, kg]) => ({ datum: plusTage(datumBerlin(), t), kg })) }
  : KEIN_GEWICHT

const BEISPIEL_LEUTE: VerwaltungStand = {
  offen: true,
  leute: BEISPIEL ? ["Du", "Eisenbert", "Frau Planke", "Kniefrei"].map((name, i) => ({ name, ich: !i, seit: "2026-12-30T18:00:00Z", gesamt: 276 - i * 12 })) : [],
}

const lies = (schluessel: string) => {
  try {
    return localStorage.getItem(schluessel)
  } catch {
    return null
  }
}
const schreib = (schluessel: string, wert: object | string | null) => {
  try {
    if (wert) localStorage.setItem(schluessel, JSON.stringify(wert))
    else localStorage.removeItem(schluessel)
  } catch {
    // Speicher gesperrt (privater Modus): gilt nur bis zum Schließen.
  }
}

const ladeText = (schluessel: string) => {
  try {
    return JSON.parse(lies(schluessel) ?? "null") as string | null
  } catch {
    return null
  }
}

function anfang() {
  if (BEISPIEL) {
    const b = beispiel(datumBerlin())
    if (FRAGE === "aus") b.tage[Object.keys(b.tage)[17]] = 3
    return b
  }
  return lade(lies(SPEICHER))
}

const REITER = ["Heute", "Challenges", "Rangliste", "Mein Jahr"] as const
/** Die Einstellungen öffnet das Zahnrad oben, sie stehen nicht unten in der Leiste. */
type Reiter = (typeof REITER)[number] | "Einstellungen"

export function App() {
  const [stand, setStand] = useState(anfang)
  const [heute, setHeute] = useState(() => datumBerlin())
  const [reiter, setReiter] = useState<Reiter>("Heute")
  /** Dorthin geht es aus den Einstellungen zurück. */
  const davor = useRef<Reiter>("Heute")
  if (reiter !== "Einstellungen") davor.current = reiter
  const [aufbau, setAufbau] = useState<{ art: Art | null } | null>(null)
  const [satz, setSatz] = useState<{
    ton: Ton
    art: Art | null
    /** Abzeichen, die es vor diesem Satz schon gab. */
    abzeichen: string[]
    level: number
    vorher: number
    ziel: number | null
    /** Der ganze Satz zählt für den Tag, an dem er begann. Beim Üben null. */
    datum: Datum | null
    nr: number
    pause: number | null
  } | null>(null)
  const [ergebnis, setErgebnis] = useState<{
    anzahl: number
    art: Art | null
    wert: number | null
    rekord: boolean
    abzeichen: string[]
    level: number
    reps: number[]
    nr: number
    /** Pause vor diesem Satz in Millisekunden. */
    pause: number | null
    davor: number | null
  } | null>(null)
  const [zurufeAus, setZurufeAus] = useState(() => ladeText(ZURUFE_AUS) === "aus")
  const letzter = useRef<Letzter | null>(null)
  const [ansage, setAnsage] = useState(() => ladeAnsage(ladeText(ANSAGE)))
  const [best, setBest] = useState<Best>(() => (BEISPIEL ? BEISPIEL_BEST : ladeBest(lies(BEST))))
  const [bestliste, setBestliste] = useState(BEISPIEL_BESTLISTE)
  const [zurufe, setZurufe] = useState(BEISPIEL_ZURUFE)
  const [wettbewerbe, setWettbewerbe] = useState(BEISPIEL_WETT)
  const [training, setTraining] = useState(BEISPIEL_TRAINING)
  const [wettFehler, setWettFehler] = useState(false)
  const [gruppen, setGruppen] = useState(BEISPIEL_GRUPPEN)
  /** Bleibt null, solange der Online-Speicher noch kein Feedback kennt. */
  const [feedback, setFeedback] = useState(BEISPIEL_FEEDBACK)
  const [unterseite, setUnterseite] = useState<"feedback" | "postfach" | "gutschrift" | "verwaltung" | null>(null)
  const [auswahl, setAuswahl] = useState<string | null>(null)
  /** Einladung aus der Adresse, bis sie beantwortet ist. */
  const [einladung, setEinladung] = useState(() => gruppeAusAdresse(location.hash))
  const [frage, setFrage] = useState<EinladungInfo | null>(null)
  const [feier, setFeier] = useState<number | null>(BEISPIEL && FRAGE === "feier" ? 22 : null)
  const [farbe, setFarbe] = useState(gemerkteFarbe)
  const [bildOffen, setBildOffen] = useState(false)
  const frames = useRef<Frame[]>([])

  const [konto, setKonto] = useState<Konto | null>(() => (BEISPIEL ? null : ladeKonto(lies(KONTO))))
  /** false: Konto aus der Testphase ohne Passwort. */
  const [hatPasswort, setHatPasswort] = useState(FRAGE !== "passwort")
  const [passwortOffen, setPasswortOffen] = useState(BEISPIEL && FRAGE === "passwort")
  const passwortGefragt = useRef(false)
  const [anmelden, setAnmelden] = useState(BEISPIEL ? FRAGE === "anmelden" : !konto)
  /** Beim allerersten Öffnen, später über „Mein Jahr“. */
  const [einfuehrung, setEinfuehrung] = useState(() => (BEISPIEL ? FRAGE === "einfuehrung" : !konto && ladeText(EINFUEHRUNG) !== "ja"))
  const [fremd, setFremd] = useState(() => (BEISPIEL && FRAGE === "fremd" ? "Safari" : fremderBrowser(navigator.userAgent)))
  const [datenschutz, setDatenschutz] = useState(BEISPIEL && FRAGE === "datenschutz")
  const [online, setOnline] = useState<"offen" | "ok" | "fehler" | "weg">("offen")
  const [version, setVersion] = useState(0)

  const standJetzt = useRef(stand)
  useEffect(() => {
    standJetzt.current = stand
    if (!BEISPIEL) schreib(SPEICHER, stand.start ? stand : null)
  }, [stand])
  useEffect(() => {
    if (!BEISPIEL) schreib(KONTO, konto)
  }, [konto])

  /** Sätze, die noch nicht online sind. */
  const [saetze, setSaetze] = useState<Satz[]>(() => (BEISPIEL ? [] : ladeSaetze(lies(SAETZE))))
  const saetzeJetzt = useRef(saetze)
  useEffect(() => {
    saetzeJetzt.current = saetze
    if (!BEISPIEL) schreib(SAETZE, saetze.length ? saetze : null)
  }, [saetze])
  const laufend = useRef<Satz | null>(null)

  const bestJetzt = useRef(best)
  useEffect(() => {
    bestJetzt.current = best
    if (!BEISPIEL) schreib(BEST, best)
  }, [best])

  /** Nur für die eigene Anzeige. Geht nie an den Online-Speicher. */
  const [gewicht, setGewicht] = useState<Gewicht>(() => (BEISPIEL ? BEISPIEL_GEWICHT : ladeGewicht(lies(GEWICHT))))
  useEffect(() => {
    if (!BEISPIEL) schreib(GEWICHT, gewicht.liste.length ? gewicht : null)
  }, [gewicht])
  const gewichte = meinGewicht(gewicht, konto?.name ?? null)

  // Abgleich beim Öffnen, nach jedem Satz, beim Zurückkommen und wenn das Netz wieder da ist.
  const code = konto?.code
  const codeJetzt = useRef(code)
  codeJetzt.current = code
  const nameJetzt = useRef(konto?.name)
  nameJetzt.current = konto?.name
  const abgleich = useCallback(async () => {
    if (!code) return
    try {
      const offen = saetzeJetzt.current.slice(0, 200)
      if (offen.length) {
        await sendeSaetze(code, offen)
        if (codeJetzt.current !== code) return
        setSaetze((s) => ohneGesendete(s, offen))
      }
      const { name, passwort, start, tage, versuche, gutschriften } = await abgleichen(code, standJetzt.current)
      // Inzwischen abgemeldet oder gelöscht: Die Antwort gehört nicht mehr hierher.
      if (codeJetzt.current !== code) return
      setStand((s) => verbinde(s, { start, tage, versuche, gutschriften }))
      // Die Verwaltung kann einen Namen ändern.
      const bisher = nameJetzt.current
      setKonto((k) => (k && k.name !== name ? { ...k, name } : k))
      if (bisher && bisher !== name) setGewicht((g) => (g.wer === bisher.toLowerCase() ? gehoert(g.liste, name) : g))
      setHatPasswort(passwort !== false)
      if (passwort === false && !passwortGefragt.current) {
        passwortGefragt.current = true
        setPasswortOffen(true)
      }
      setOnline("ok")
      setVersion((v) => v + 1)
      // Beiwerk: Klappt das nicht, läuft der Rest trotzdem.
      const [b, z, w, t, g, f] = await Promise.allSettled([
        holeBestwerte(code, bestJetzt.current),
        holeZurufe(code),
        holeWettbewerbe(code),
        holeTraining(code),
        holeGruppen(code),
        holeFeedback(code),
      ])
      if (codeJetzt.current !== code) return
      if (b.status === "fulfilled") {
        setBestliste(b.value)
        const eigene = Object.fromEntries(b.value.filter((x) => x.ich).map((x) => [x.art, x.wert])) as Best
        setBest((alt) => verbindeBest(alt, eigene))
      }
      if (z.status === "fulfilled") setZurufe(z.value)
      if (t.status === "fulfilled") setTraining(t.value)
      if (g.status === "fulfilled") setGruppen(g.value)
      if (f.status === "fulfilled") setFeedback(f.value)
      setWettFehler(w.status === "rejected")
      if (w.status === "fulfilled") setWettbewerbe(w.value)
    } catch (e) {
      if (codeJetzt.current === code) setOnline(istWeg(e) ? "weg" : "fehler")
    }
  }, [code])
  useEffect(() => {
    void abgleich()
    const da = () => document.visibilityState === "visible" && void abgleich()
    window.addEventListener("online", da)
    document.addEventListener("visibilitychange", da)
    return () => {
      window.removeEventListener("online", da)
      document.removeEventListener("visibilitychange", da)
    }
  }, [abgleich])

  // Ein Einladungslink kann auch in die schon offene App führen.
  useEffect(() => {
    const neu = () => setEinladung(gruppeAusAdresse(location.hash))
    window.addEventListener("hashchange", neu)
    return () => window.removeEventListener("hashchange", neu)
  }, [])
  useEffect(() => {
    if (!code || !einladung || online !== "ok") return
    let aktuell = true
    rufe<EinladungInfo | null>("einladung", { code, einladung }).then(
      (info) => {
        if (!aktuell) return
        // Der allgemeine Link und Gruppen, in denen man schon ist, brauchen keine Frage.
        if (info && !info.dabei) setFrage(info)
        else setEinladung("")
      },
      () => {} // Beim nächsten Abgleich noch mal.
    )
    return () => {
      aktuell = false
    }
  }, [code, einladung, online, version])

  // Nach Mitternacht oder beim Zurückkommen in die App den Tag neu bestimmen.
  useEffect(() => {
    const pruefe = () => setHeute(datumBerlin())
    const uhr = setInterval(pruefe, 30_000)
    document.addEventListener("visibilitychange", pruefe)
    return () => {
      clearInterval(uhr)
      document.removeEventListener("visibilitychange", pruefe)
    }
  }, [])

  const merken = useCallback((f: Frame) => {
    if (frames.current.length < MAX_BILDER) frames.current.push(f)
  }, [])
  const satzDatum = satz?.datum
  const satzArt = satz?.art
  const onRep = useCallback(
    () => {
      setStand((s) => plusEins(s, satzDatum ?? datumBerlin()))
      if (!satzDatum) return
      // Nach jedem Liegestütz merken: Schließt jemand die App mitten im Satz, fehlt trotzdem nichts.
      const alt = laufend.current
      const jetzt = new Date()
      const satz: Satz = alt
        ? { ...alt, anzahl: alt.anzahl + 1, dauer: Math.min(86400, Math.round((+jetzt - Date.parse(alt.beginn)) / 1000)) }
        : { id: crypto.randomUUID(), datum: satzDatum, beginn: jetzt.toISOString(), dauer: 0, anzahl: 1, art: satzArt ?? null }
      laufend.current = satz
      setSaetze((s) => merke(s, satz))
    },
    [satzDatum, satzArt]
  )

  const tuGruppe = async ({ fn, ...angaben }: GruppenAktion) => {
    if (!code) return ""
    try {
      await rufe(fn, { code, ...angaben })
    } catch (e) {
      return fehlerText(e)
    }
    // Die Änderung ist gespeichert, auch wenn das Neuladen jetzt nicht klappt.
    await holeGruppen(code).then(
      (alle) => {
        setGruppen(alle)
        if ("einladung" in angaben) setAuswahl(gruppeZu(alle, angaben.einladung)?.id ?? null)
      },
      () => {}
    )
    return ""
  }

  const tuFeedback = async ({ fn, ...angaben }: FeedbackAktion) => {
    if (!code) return ""
    try {
      await rufe(fn, { code, ...angaben })
    } catch (e) {
      return fehlerText(e)
    }
    await holeFeedback(code).then(
      (f) => codeJetzt.current === code && setFeedback(f),
      () => {}
    )
    return ""
  }

  const l = lage(stand, heute)
  const trainingAlle = mitOffenen(training, saetze)

  const alleAbzeichen = abzeichen(l, best, stand)
  const meinLevel = level(l.phase === "vorher" ? 0 : l.gesamt)
  const erreicht = alleAbzeichen.filter((a) => a.ist >= a.ziel)

  const starten = (art: Art | null) => {
    frames.current = []
    laufend.current = null
    setAufbau(null)
    setErgebnis(null)
    setSatz({
      ton: erstelleTon(ansage),
      art,
      abzeichen: erreicht.map((a) => a.id),
      level: meinLevel.nr,
      vorher: l.phase === "laeuft" ? l.heute : 0,
      ziel: l.phase === "laeuft" ? l.tag : null,
      datum: l.phase === "laeuft" || l.phase === "aus" ? heute : null,
      nr: naechsteNr(heute, trainingAlle[heute]?.saetze ?? 0, letzter.current),
      pause: pauseSeit(letzter.current, Date.now()),
    })
  }

  if (satz)
    return (
      <Zaehlen
        ton={satz.ton}
        vorher={satz.vorher}
        ziel={satz.ziel}
        art={satz.art}
        nr={satz.nr}
        pause={satz.pause}
        onFrame={merken}
        onRep={onRep}
        onFertig={(anzahl, wert, reps) => {
          satz.ton.close()
          setSatz(null)
          if (anzahl === null) {
            setAufbau({ art: satz.art })
            return
          }
          if (stufeGeschafft(satz.vorher, anzahl, satz.ziel)) setFeier(satz.ziel)
          // Vor dem Start ist alles Übung, auch die Rekorde.
          const neu: Best = {}
          if (l.phase !== "vorher") {
            if (anzahl > 0) neu.satz = anzahl
            if (satz.art && wert) neu[satz.art] = wert
          }
          const rekord = satz.art
            ? neu[satz.art] !== undefined && istBesser(satz.art, neu[satz.art]!, best[satz.art])
            : neu.satz !== undefined && best.satz !== undefined && neu.satz > best.satz
          // Gleich merken, damit der Abgleich unten den neuen Wert mitschickt.
          bestJetzt.current = verbindeBest(best, neu)
          setBest(bestJetzt.current)
          const davor = letzter.current
          setErgebnis({
            anzahl, art: satz.art, wert, rekord, abzeichen: satz.abzeichen, level: satz.level, reps, nr: satz.nr,
            pause: satz.pause !== null && reps.length ? Date.now() - (performance.now() - reps[0]) - satz.pause : null,
            davor: satz.pause !== null && davor && !davor.art && !satz.art ? davor.anzahl : null,
          })
          if (reps.length)
            letzter.current = {
              datum: satz.datum ?? heute, nr: satz.nr, anzahl, art: satz.art,
              ende: Date.now() - (performance.now() - reps[reps.length - 1]),
            }
          void abgleich()
        }}
      />
    )

  if (fremd) return <BrowserWechsel browser={fremd} onWeiter={() => setFremd(null)} />

  if (einfuehrung)
    return (
      <Einfuehrung
        onFertig={() => {
          setEinfuehrung(false)
          schreib(EINFUEHRUNG, "ja")
        }}
      />
    )

  if (datenschutz) return <DatenschutzSeite onZurueck={() => setDatenschutz(false)} />

  if (anmelden)
    return (
      <Anmelden
        einladung={einladung}
        vorStart={l.phase === "vorher"}
        onKonto={(k) => {
          setKonto(k)
          // Vor dem Anmelden Eingetragenes gehört jetzt zu diesem Konto.
          setGewicht((g) => (g.wer === null && g.liste.length ? gehoert(g.liste, k.name) : g))
          setAnmelden(false)
        }}
        onSpaeter={() => setAnmelden(false)}
      />
    )
  const frei = !aufbau && !ergebnis && feier === null
  if (passwortOffen && frei && (konto || BEISPIEL))
    return (
      <PasswortSetzen
        konto={konto ?? { name: "Du", code: "" }}
        hatSchon={hatPasswort}
        onFertig={() => {
          setHatPasswort(true)
          setPasswortOffen(false)
        }}
        onZurueck={() => setPasswortOffen(false)}
      />
    )
  if (konto && frage && frei)
    return (
      <EinladungFrage
        info={frage}
        einladung={einladung}
        onAktion={tuGruppe}
        onFertig={(beigetreten) => {
          setFrage(null)
          setEinladung("")
          if (beigetreten) setReiter("Rangliste")
        }}
      />
    )

  if (aufbau)
    return (
      <main className="blatt">
        <h1>Stell dein Handy schräg vor dich</h1>
        <Position />
        <p>
          Etwa 2 m Abstand, hochkant und angelehnt. Dein ganzer Körper muss im Bild sein, auch die
          Beine.
        </p>
        <p className="leise">Das Kamerabild bleibt auf deinem Handy.</p>
        <details className="daten">
          <summary>Tipps, damit alles zählt</summary>
          <ZaehlTipps />
        </details>
        <section>
          <h2>Beim Zählen</h2>
          <div className="umschalter">
            {ANSAGEN.map(([a, name]) => (
              <button
                key={a}
                aria-pressed={a === ansage}
                onClick={() => {
                  setAnsage(a)
                  schreib(ANSAGE, a)
                  // Gleich einmal vorspielen.
                  const probe = erstelleTon(a)
                  probe.rep(1)
                  probe.close()
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </section>
        <div className="unten">
          <button className="haupt" onClick={() => starten(aufbau.art)}>
            Kamera starten
          </button>
          <button className="neben" onClick={() => setAufbau(null)}>
            Zurück
          </button>
        </div>
      </main>
    )

  const inhalt = bildInhalt(l)
  if (bildOffen && inhalt) return <BildTeilen inhalt={inhalt} onZurueck={() => setBildOffen(false)} />

  if (feier !== null)
    return (
      <Feier stufe={feier} serie={l.phase === "vorher" ? 0 : l.serie}>
        <div className="unten">
          <button className="haupt" onClick={() => setFeier(null)}>
            Weiter
          </button>
          {inhalt && (
            <button className="neben" onClick={() => setBildOffen(true)}>
              Bild teilen
            </button>
          )}
        </div>
      </Feier>
    )

  if (ergebnis !== null) {
    const challenge = CHALLENGES.find((c) => c.art === ergebnis.art)
    const neue = erreicht.filter((a) => !ergebnis.abzeichen.includes(a.id))
    const zaehltFuer = (wettbewerbe ?? []).filter(
      (w) => w.dabei && zustand(w, heute) === "laeuft" && !w.leute.some((p) => p.ich && p.aus)
    )
    const saetze = `${ergebnis.anzahl} ${ergebnis.anzahl === 1 ? "Liegestütz" : "Liegestütze"}`
    return (
      <main className="blatt">
        <h1>
          {ergebnis.anzahl === 0
            ? "In diesem Satz wurde nichts gezählt"
            : challenge && ergebnis.wert
              ? `${wertText(challenge.art, ergebnis.wert)} ${challenge.einheit}`
              : `${saetze} in diesem Satz`}
        </h1>
        {ergebnis.anzahl === 0 && (
          <>
            <p>Prüf das einmal, dann klappt es meistens:</p>
            <ZaehlTipps />
          </>
        )}
        {challenge && ergebnis.anzahl > 0 && (
          <p>{ergebnis.wert ? challenge.name : `${challenge.name}: diesmal nicht geschafft. Gleich noch mal?`}</p>
        )}
        {ergebnis.rekord && <p className="rekord">Neuer Rekord!</p>}
        {meinLevel.nr > ergebnis.level && (
          <p className="rekord">
            Level {meinLevel.nr} erreicht: {meinLevel.name}
          </p>
        )}
        {neue.length > 0 && (
          <p className="rekord">
            {neue.length === 1 ? "Neues Abzeichen" : "Neue Abzeichen"}: {neue.map((a) => a.name).join(", ")}
          </p>
        )}
        {ergebnis.anzahl > 0 && (
          <KiloSatz
            kg={gedrueckt({ [heute]: stand.tage[heute] || ergebnis.anzahl }, gewichte)}
            heute={!!stand.tage[heute]}
          />
        )}
        {l.phase === "vorher" && <p>Das war zum Üben. Gezählt wird ab dem 1. Januar.</p>}
        {ergebnis.anzahl > 0 && (
          <dl>
            {zusammenfassung({
              ...ergebnis,
              tag: l.phase === "laeuft" ? { heute: l.heute, ziel: l.tag } : null,
            }).map(([name, wert]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{wert}</dd>
              </div>
            ))}
          </dl>
        )}
        {ergebnis.anzahl > 0 && zaehltFuer.length > 0 && (
          <section className="zaehlt-fuer">
            <h2>Zählt auch für</h2>
            <dl>
              {zaehltFuer.map((w) => (
                <div key={w.id}>
                  <dt>{w.name}</dt>
                  <dd>{fortschritt(w, heute)?.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {frames.current.length > 0 && (
          <TestdatenTeilen frames={frames.current} gezaehlt={ergebnis.anzahl} />
        )}
        {Aufnahme && frames.current.length > 0 && (
          <Suspense>
            <Aufnahme frames={frames.current} gezaehlt={ergebnis.anzahl} />
          </Suspense>
        )}
        <div className="unten">
          {letzter.current && <Pausenuhr seit={letzter.current.ende} />}
          <button className="haupt" onClick={() => setErgebnis(null)}>
            Weiter
          </button>
          <button className="neben" onClick={() => starten(ergebnis.art)}>
            {challenge ? "Noch ein Versuch" : "Noch ein Satz"}
          </button>
        </div>
      </main>
    )
  }

  const kontoBereich = konto && (
    <KontoBereich
      konto={konto}
      online={online}
      hatPasswort={hatPasswort}
      onPasswort={() => setPasswortOffen(true)}
      onWeg={(geloescht) => {
        if (geloescht) setGewicht(KEIN_GEWICHT)
        setStand(LEER)
        setBest({})
        setSaetze([])
        setBestliste([])
        setZurufe(KEINE_ZURUFE)
        setWettbewerbe(null)
        setGruppen(null)
        setFeedback(null)
        setUnterseite(null)
        setAuswahl(null)
        setFrage(null)
        setTraining({})
        setKonto(null)
        setHatPasswort(true)
        passwortGefragt.current = false
        setOnline("offen")
        setReiter("Heute")
        setAnmelden(true)
      }}
    />
  )

  return (
    <div className="app">
      <Kopf>
        <button
          className="zahnrad"
          aria-label="Einstellungen"
          aria-pressed={reiter === "Einstellungen"}
          onClick={() => {
            setUnterseite(null)
            setReiter("Einstellungen")
          }}
        >
          <Zahnrad />
        </button>
      </Kopf>
      {reiter === "Heute" && (
        <Heute
          lage={l}
          post={hinweis(feedback)?.text ?? ""}
          onPost={() => {
            setUnterseite(hinweis(feedback)?.ziel ?? null)
            setReiter("Einstellungen")
          }}
          zuruf={zurufeAus ? "" : zurufText(zurufe.bekommen)}
          onAppSchuld={feedback ? () => { setUnterseite("feedback"); setReiter("Einstellungen") } : undefined}
          onZaehlen={() => setAufbau({ art: null })}
          onNeu={async () => {
            if (code) {
              // Erst alles vom Handy hochladen: Vielleicht war der Tag doch geschafft.
              await abgleich()
              try {
                await starteNeu(code)
              } catch (e) {
                return fehlerText(e)
              }
              await abgleich()
            } else setStand((s) => neuStart(s, heute))
            return ""
          }}
        />
      )}
      {reiter === "Challenges" && (
        <Challenges
          best={best}
          zeilen={bestliste}
          angemeldet={!!konto || BEISPIEL}
          onStart={(art) => setAufbau({ art })}
          wettbewerbe={wettbewerbe}
          fehler={wettFehler || online === "fehler"}
          heute={heute}
          onAnmelden={() => setAnmelden(true)}
          onAktion={async (a) => {
            if (!code) return ""
            try {
              if (a.art === "erstellen") await rufe("erstellen", { code, neu: a.angaben })
              else if (a.art === "mitmachen") await rufe("mitmachen", { code, welche: a.id, dabei: a.dabei })
              else await rufe("entfernen", { code, welche: a.id })
              setWettbewerbe(await holeWettbewerbe(code))
              return ""
            } catch (e) {
              return fehlerText(e)
            }
          }}
        />
      )}
      {reiter === "Rangliste" && (
        <Rangliste
          konto={konto}
          version={version}
          beispiel={BEISPIEL_LISTE}
          heute={BEISPIEL ? "2027-01-23" : heute}
          gesendet={zurufe.gesendet}
          sorten={zurufe.sorten}
          onGesendet={(name, zuruf) => setZurufe((z) => ({ ...z, gesendet: { ...z.gesendet, [name]: zuruf } }))}
          onAnmelden={() => setAnmelden(true)}
          gruppen={gruppen}
          auswahl={auswahl}
          onAuswahl={setAuswahl}
          onGruppe={tuGruppe}
        />
      )}
      {reiter === "Einstellungen" && unterseite === "feedback" && feedback && (
        <FeedbackSeite meine={feedback.meine} onAktion={tuFeedback} onZurueck={() => setUnterseite(null)} />
      )}
      {reiter === "Einstellungen" && unterseite === "postfach" && feedback?.postfach && (
        <Postfach alle={feedback.postfach} onAktion={tuFeedback} onZurueck={() => setUnterseite(null)} />
      )}
      {reiter === "Einstellungen" && unterseite === "gutschrift" && (
        <GutschriftSeite
          laden={() => (code ? holeGutschriften(code) : Promise.resolve(BEISPIEL_GUT))}
          onGut={async (wen, datum, gut) => {
            if (!code) return ""
            try {
              await rufe("tag_gutschreiben", { code, wen, datum, gut })
            } catch (e) {
              return fehlerText(e)
            }
            void abgleich()
            return ""
          }}
          onZurueck={() => setUnterseite(null)}
        />
      )}
      {reiter === "Einstellungen" && unterseite === "verwaltung" && (
        <VerwaltungSeite
          laden={() => (code ? rufe<VerwaltungStand>("verwaltung", { code }) : Promise.resolve(BEISPIEL_LEUTE))}
          onAktion={async ({ fn, ...angaben }) => {
            if (!code) return null
            const neu = await rufe<string | null>(fn, { code, ...angaben })
            void abgleich()
            return neu
          }}
          onZurueck={() => setUnterseite(null)}
        />
      )}
      {reiter === "Mein Jahr" && !unterseite && (
        <Jahr lage={l} best={best} besterTag={Math.max(0, ...Object.values(stand.tage))}>
          {online === "weg" && kontoBereich}
          {konto && online === "fehler" && (
            <p role="status" className="fehler">
              Dein Stand ist noch nicht online gespeichert. Ich versuche es wieder, sobald du die
              App öffnest.
            </p>
          )}
          {inhalt && (
            <button className="neben links" onClick={() => setBildOffen(true)}>
              Bild teilen
            </button>
          )}
          <Kalender stand={stand} heute={heute} training={trainingAlle} />
          <Statistik stand={stand} heute={heute} training={trainingAlle} />
          <Kilos stand={stand} heute={heute} liste={gewichte} onListe={(liste) => setGewicht(gehoert(liste, konto?.name ?? null))} />
          <AbzeichenListe alle={alleAbzeichen} />
          {!konto && (
            <button className="neben links" onClick={() => setAnmelden(true)}>
              Anmelden und online speichern
            </button>
          )}
        </Jahr>
      )}
      {reiter === "Einstellungen" && !unterseite && (
        <main className="seite einstellungen">
          <button className="neben links" onClick={() => setReiter(davor.current)}>
            Zurück
          </button>
          <h1>Einstellungen</h1>
          {feedback && (
            <section className="feedback">
              <h2>Feedback</h2>
              <p>Etwas klappt nicht oder du hast eine Idee?</p>
              <button className="haupt" onClick={() => setUnterseite("feedback")}>
                Feedback geben
              </button>
              {feedback.postfach && (
                <button className="neben" onClick={() => setUnterseite("postfach")}>
                  Postfach ({feedback.postfach.filter((p) => !p.erledigt).length} offen)
                </button>
              )}
              {feedback.postfach && (
                <button className="neben" onClick={() => setUnterseite("gutschrift")}>
                  Tag gutschreiben
                </button>
              )}
              {feedback.postfach && (
                <button className="neben" onClick={() => setUnterseite("verwaltung")}>
                  Konten verwalten
                </button>
              )}
            </section>
          )}
          <ErinnerungWahl />
          <Startbildschirm />
          <h2>Zurufe von anderen</h2>
          <div className="umschalter">
            {[false, true].map((aus) => (
              <button
                key={String(aus)}
                aria-pressed={aus === zurufeAus}
                onClick={() => {
                  setZurufeAus(aus)
                  schreib(ZURUFE_AUS, aus ? "aus" : null)
                }}
              >
                {aus ? "Ausblenden" : "Anzeigen"}
              </button>
            ))}
          </div>
          <h2>Aussehen</h2>
          <div className="umschalter">
            {FARBEN.map(([f, name]) => (
              <button
                key={f}
                aria-pressed={f === farbe}
                onClick={() => {
                  waehleFarbe(f)
                  setFarbe(f)
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {kontoBereich}
          {!konto && (
            <button className="neben links" onClick={() => setAnmelden(true)}>
              Anmelden und online speichern
            </button>
          )}
          <h2>Über die App</h2>
          <button className="neben links" onClick={() => setEinfuehrung(true)}>
            So funktioniert es
          </button>
          <button className="neben links" onClick={() => setDatenschutz(true)}>
            Kontakt und Datenschutz
          </button>
        </main>
      )}
      <nav>
        {REITER.map((r) => (
          <button key={r} aria-current={r === reiter ? "page" : undefined} onClick={() => { setReiter(r); setUnterseite(null) }}>
            {r}
          </button>
        ))}
      </nav>
    </div>
  )
}

/** Läuft auf dem Ergebnis mit, damit man die Pause zum nächsten Satz sieht. */
function Pausenuhr({ seit }: { seit: number }) {
  const [, neu] = useState(0)
  useEffect(() => {
    const takt = setInterval(() => neu((n) => n + 1), 500)
    return () => clearInterval(takt)
  }, [])
  return <p className="pausenuhr">Pause {uhr(Date.now() - seit)}</p>
}
