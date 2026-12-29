import { useState } from "react"
import { eintragen, entfernen, gedrueckt, kiloText, leseKg, vergleich } from "./gewicht"
import type { Eintrag } from "./gewicht"
import type { Datum, Stand } from "./tage"

const datumText = (d: Datum) => `${Number(d.slice(8))}.${Number(d.slice(5, 7))}.${d.slice(0, 4)}`

export const Privat = () => (
  <p className="leise">
    Dein Gewicht siehst nur du. Es bleibt in diesem Browser und wird nicht verschickt. Auf einem neuen Handy oder wenn du die Browserdaten löschst, ist es weg. Safari löscht es auch, wenn du die App länger nicht öffnest.
  </p>
)

/** Nach einem Satz, nur wenn ein Gewicht eingetragen ist. */
export function KiloSatz({ kg, heute }: { kg: number | null; heute: boolean }) {
  if (!kg) return null
  const wie = vergleich(kg)
  return (
    <p>
      {heute ? "Heute hast du schon" : "In diesem Satz hast du"} <strong>{kiloText(kg)}</strong> gedrückt{wie && `, so viel wie ${wie}`}.
    </p>
  )
}

type Props = { stand: Stand; heute: Datum; liste: Eintrag[]; onListe: (liste: Eintrag[]) => void }

export function Kilos({ stand, heute, liste, onListe }: Props) {
  const [offen, setOffen] = useState(false)
  const [kg, setKg] = useState("")
  const [datum, setDatum] = useState(heute)
  const [fehler, setFehler] = useState("")
  const gesamt = gedrueckt(stand.tage, liste)
  const auf = () => {
    setKg("")
    setDatum(heute)
    setFehler("")
    setOffen(true)
  }
  return (
    <section className="kilos">
      <h2>Gedrückte Kilos</h2>
      {gesamt === null ? (
        <p>Wie viel hast du schon gedrückt? Trag dafür dein Körpergewicht ein, wenn du magst.</p>
      ) : gesamt === 0 ? (
        <p>Sobald deine Liegestütze zählen, siehst du hier, wie viel du gedrückt hast.</p>
      ) : (
        <p>
          <strong>{kiloText(gesamt)}</strong>
          {vergleich(gesamt) && <span>So viel wie {vergleich(gesamt)}</span>}
        </p>
      )}
      {liste.length > 1 && <Kurve liste={liste} />}
      {offen ? (
        <form
          className="felder"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            const n = leseKg(kg)
            if (n === null) return setFehler("Trag dein Gewicht in Kilogramm ein, zum Beispiel 75 oder 75,5.")
            if (!datum || datum > heute) return setFehler("Der Tag darf nicht in der Zukunft liegen.")
            onListe(eintragen(liste, datum, n))
            setOffen(false)
          }}
        >
          <label>
            Dein Gewicht in kg
            <input inputMode="decimal" autoComplete="off" autoFocus value={kg} onChange={(e) => setKg(e.target.value)} />
          </label>
          <label>
            Gewogen am
            <input type="date" max={heute} value={datum} onChange={(e) => setDatum(e.target.value)} />
          </label>
          <Privat />
          {fehler && (
            <p role="alert" className="fehler">
              {fehler}
            </p>
          )}
          <button className="haupt">Gewicht speichern</button>
          <button type="button" className="neben" onClick={() => setOffen(false)}>
            Abbrechen
          </button>
        </form>
      ) : (
        <button className="neben links" onClick={auf}>
          {liste.length ? "Neues Gewicht eintragen" : "Gewicht eintragen"}
        </button>
      )}
      {liste.length > 0 && (
        <details className="daten">
          <summary>Meine Einträge</summary>
          <ul>
            {[...liste].reverse().map((e) => (
              <li key={e.datum}>
                <span>{datumText(e.datum)}</span>
                <strong>{kiloText(e.kg)}</strong>
                <button className="neben" aria-label={`Eintrag vom ${datumText(e.datum)} löschen`} onClick={() => onListe(entfernen(liste, e.datum))}>
                  Löschen
                </button>
              </li>
            ))}
          </ul>
          <Privat />
        </details>
      )}
      <details className="daten">
        <summary>So wird gerechnet</summary>
        <p>
          Beim Liegestütz drückst du nicht dein ganzes Gewicht, ein Teil liegt auf den Füßen. Die App rechnet mit etwa zwei Dritteln. Bei 75 kg sind das rund 50 kg pro Liegestütz.
        </p>
        <p>Für jeden Tag gilt das Gewicht, das du davor zuletzt eingetragen hast. Die Vergleiche sind grobe Werte.</p>
      </details>
    </section>
  )
}

const B = 320
const H = 130
const RAND = 10

/** Gewicht über die Zeit. Die Abstände entsprechen den Tagen. Alle Werte stehen auch unter „Meine Einträge“. */
function Kurve({ liste }: { liste: Eintrag[] }) {
  const [gewaehlt, setGewaehlt] = useState<Datum | null>(null)
  const zeit = (e: Eintrag) => Date.parse(e.datum)
  const von = zeit(liste[0])
  const spanne = zeit(liste.at(-1)!) - von
  const werte = liste.map((e) => e.kg)
  const mitte = (Math.min(...werte) + Math.max(...werte)) / 2
  // Mindestens 4 kg hoch, damit kleine Schwankungen klein aussehen.
  const hoehe = Math.max(4, Math.max(...werte) - Math.min(...werte))
  const punkte = liste.map((e) => ({
    ...e,
    x: RAND + ((zeit(e) - von) / spanne) * (B - 2 * RAND),
    y: H / 2 - ((e.kg - mitte) / hoehe) * (H - 2 * RAND),
  }))
  const da = punkte.find((p) => p.datum === gewaehlt) ?? punkte.at(-1)!
  const waehle = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * B
    setGewaehlt(punkte.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a)).datum)
  }
  return (
    <div className="kurve">
      <p aria-live="polite">
        <span>{datumText(da.datum)}</span>
        <strong>{kiloText(da.kg)}</strong>
      </p>
      <svg
        viewBox={`0 0 ${B} ${H}`}
        role="img"
        aria-label={`Gewicht vom ${datumText(liste[0].datum)} mit ${kiloText(liste[0].kg)} bis ${datumText(liste.at(-1)!.datum)} mit ${kiloText(liste.at(-1)!.kg)}`}
        onPointerDown={waehle}
        onPointerMove={(e) => e.pointerType === "mouse" && waehle(e)}
      >
        <path d={`M${punkte.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`} />
        {punkte.length <= 20 && punkte.map((p) => <circle key={p.datum} cx={p.x} cy={p.y} r="4" />)}
        <circle className="da" cx={da.x} cy={da.y} r="7" />
      </svg>
      <p className="leise">
        <span>{datumText(liste[0].datum)}</span>
        <span>{datumText(liste.at(-1)!.datum)}</span>
      </p>
    </div>
  )
}
