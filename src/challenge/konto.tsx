import { useState } from "react"
import { DatenschutzSeite } from "./datenschutz"
import { Kopf } from "./logo"
import { fehlerText, istWeg, meldeAn, neuerCode, registriere, rufe, setzePasswort } from "./online"
import type { Konto } from "./online"

const Datenschutz = ({ onAuf }: { onAuf: () => void }) => (
  <button type="button" className="neben links" onClick={onAuf}>
    Kontakt und Datenschutz
  </button>
)

const Fehler = ({ text }: { text: string }) =>
  text ? (
    <p role="alert" className="fehler">
      {text}
    </p>
  ) : null

type PasswortProps = { name: string; wert: string; neu: boolean; onWert: (wert: string) => void }

/** Mit „Anzeigen“ statt einem zweiten Feld zum Wiederholen. */
function PasswortFeld({ name, wert, neu, onWert }: PasswortProps) {
  const [sichtbar, setSichtbar] = useState(false)
  return (
    <div className="passwort">
      <label>
        {name}
        <input
          required
          type={sichtbar ? "text" : "password"}
          minLength={neu ? 8 : undefined}
          autoComplete={neu ? "new-password" : "current-password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={wert}
          onChange={(e) => onWert(e.target.value)}
        />
      </label>
      <button type="button" className="neben" aria-pressed={sichtbar} aria-label={`${name} anzeigen`} onClick={() => setSichtbar(!sichtbar)}>
        {sichtbar ? "Verbergen" : "Anzeigen"}
      </button>
      {neu && <small>Mindestens 8 Zeichen</small>}
    </div>
  )
}

type AnmeldenProps = {
  einladung: string
  vorStart: boolean
  onKonto: (konto: Konto) => void
  onSpaeter: () => void
}

export function Anmelden({ einladung, vorStart, onKonto, onSpaeter }: AnmeldenProps) {
  const [schonDabei, setSchonDabei] = useState(false)
  const [daten, setDaten] = useState(false)
  const [name, setName] = useState("")
  const [passwort, setPasswort] = useState("")
  const [gruppe, setGruppe] = useState(einladung)
  // Bleibt bei einem neuen Versuch gleich: Kam nur die Antwort nicht an, ist das Konto schon da.
  const [code] = useState(neuerCode)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState("")

  const los = async (e: React.FormEvent) => {
    e.preventDefault()
    if (laeuft) return
    setLaeuft(true)
    setFehler("")
    try {
      onKonto(await (schonDabei ? meldeAn(name, passwort, code) : registriere(name, passwort, code, gruppe)))
    } catch (f) {
      // Eine abgelaufene Einladung soll niemanden aussperren.
      if (f instanceof Error && f.message === "einladung_falsch") {
        setGruppe("")
        setFehler("Die Einladung in die Gruppe gilt nicht mehr. Tippe noch mal auf „Mitmachen“, dann bist du ohne die Gruppe dabei.")
      } else setFehler(fehlerText(f))
      setLaeuft(false)
    }
  }

  // Hier statt in der App, damit schon Getipptes erhalten bleibt.
  if (daten) return <DatenschutzSeite onZurueck={() => setDaten(false)} />

  return (
    <main className="blatt">
      <Kopf />
      <h1>{schonDabei ? "Mach da weiter, wo du warst" : "Jeden Tag ein Liegestütz mehr"}</h1>
      {!schonDabei && (
        <p>
          Tag 1 ist einer, Tag 365 sind 365. {vorStart ? "Los geht es am 1. Januar." : "Dein Tag 1 beginnt mit deinem ersten Liegestütz."}
        </p>
      )}
      <form className="felder" onSubmit={los}>
        <label>
          Benutzername
          <input
            required
            minLength={2}
            maxLength={20}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <PasswortFeld key={String(schonDabei)} name="Passwort" neu={!schonDabei} wert={passwort} onWert={setPasswort} />
        <Fehler text={fehler} />
        <button className="haupt" disabled={laeuft}>
          {laeuft ? "Einen Moment …" : schonDabei ? "Anmelden" : "Mitmachen"}
        </button>
      </form>
      <button
        className="neben"
        onClick={() => {
          setSchonDabei(!schonDabei)
          setFehler("")
        }}
      >
        {schonDabei ? "Neues Konto erstellen" : "Ich habe schon ein Konto"}
      </button>
      {schonDabei ? (
        <details className="daten">
          <summary>Passwort vergessen?</summary>
          <p>Frag die Person, die dich eingeladen hat. Wer sich um die App kümmert, kann dir ein neues Passwort geben.</p>
        </details>
      ) : (
        <p className="leise">Mitmachen ab 18. Alle sehen deinen Benutzernamen, nimm also nicht deinen vollen Namen.</p>
      )}
      <Datenschutz onAuf={() => setDaten(true)} />
      <div className="unten">
        <button className="neben" onClick={onSpaeter}>
          Erst mal nur ausprobieren
        </button>
      </div>
    </main>
  )
}

type PasswortSetzenProps = {
  konto: Konto
  /** Konten aus der Testphase haben noch keins. */
  hatSchon: boolean
  onFertig: () => void
  onZurueck: () => void
}

export function PasswortSetzen({ konto, hatSchon, onFertig, onZurueck }: PasswortSetzenProps) {
  const [alt, setAlt] = useState("")
  const [neu, setNeu] = useState("")
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState("")
  return (
    <main className="blatt">
      <h1>{hatSchon ? "Passwort ändern" : "Leg dein Passwort fest"}</h1>
      <p>
        {hatSchon
          ? "Danach sind alle anderen Handys abgemeldet."
          : `Ab jetzt meldest du dich mit „${konto.name}“ und deinem Passwort an, auch auf einem neuen Handy.`}
      </p>
      <form
        className="felder"
        onSubmit={async (e) => {
          e.preventDefault()
          if (laeuft) return
          setLaeuft(true)
          setFehler("")
          try {
            await setzePasswort(konto.code, alt, neu)
            onFertig()
          } catch (f) {
            setFehler(f instanceof Error && f.message === "anmeldung_falsch" ? "Das bisherige Passwort stimmt nicht." : fehlerText(f))
            setLaeuft(false)
          }
        }}
      >
        {/* Damit der Passwort-Speicher des Handys den Namen dazu kennt. */}
        <input hidden readOnly autoComplete="username" value={konto.name} />
        {hatSchon && <PasswortFeld name="Bisheriges Passwort" neu={false} wert={alt} onWert={setAlt} />}
        <PasswortFeld name="Neues Passwort" neu wert={neu} onWert={setNeu} />
        <Fehler text={fehler} />
        <button className="haupt" disabled={laeuft}>
          {laeuft ? "Einen Moment …" : "Passwort speichern"}
        </button>
      </form>
      <div className="unten">
        <button className="neben" onClick={onZurueck}>
          {hatSchon ? "Zurück" : "Später"}
        </button>
      </div>
    </main>
  )
}

type KontoProps = {
  konto: Konto
  online: "offen" | "ok" | "fehler" | "weg"
  hatPasswort: boolean
  onPasswort: () => void
  /** true: Das Konto ist gelöscht, nicht nur abgemeldet. */
  onWeg: (geloescht: boolean) => void
}

export function KontoBereich({ konto, online, hatPasswort, onPasswort, onWeg }: KontoProps) {
  const [frage, setFrage] = useState<"abmelden" | "loeschen" | null>(null)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState("")

  const loeschen = async () => {
    setLaeuft(true)
    setFehler("")
    try {
      await rufe("loeschen", { code: konto.code })
      onWeg(true)
    } catch (e) {
      // Schon auf einem anderen Handy gelöscht: Dann ist hier nur noch aufzuräumen.
      if (istWeg(e)) return onWeg(true)
      setFehler(fehlerText(e))
      setLaeuft(false)
    }
  }

  if (online === "weg")
    return (
      <section className="konto">
        <h2>Du bist auf diesem Handy abgemeldet</h2>
        <p>Das Passwort von {konto.name} wurde geändert oder das Konto gelöscht.</p>
        <button className="haupt" onClick={() => onWeg(false)}>
          Neu anmelden
        </button>
      </section>
    )

  return (
    <section className="konto">
      <h2>Angemeldet als {konto.name}</h2>
      <button className="neben" onClick={onPasswort}>
        {hatPasswort ? "Passwort ändern" : "Passwort festlegen"}
      </button>
      {frage ? (
        <div className="frage">
          <p>
            {frage === "loeschen"
              ? "Konto und alle Liegestütze endgültig löschen? Das lässt sich nicht rückgängig machen."
              : online !== "ok"
                ? "Dein Stand ist noch nicht online gespeichert. Wenn du dich jetzt abmeldest, geht das Letzte verloren."
                : hatPasswort
                  ? "Zum Weitermachen brauchst du deinen Benutzernamen und dein Passwort."
                  : "Du hast noch kein Passwort. Ohne kommst du nicht wieder in dein Konto."}
          </p>
          <button
            className="gefahr"
            disabled={laeuft}
            onClick={frage === "loeschen" ? loeschen : () => onWeg(false)}
          >
            {frage === "loeschen" ? "Endgültig löschen" : "Abmelden"}
          </button>
          <button className="neben" disabled={laeuft} onClick={() => setFrage(null)}>
            Abbrechen
          </button>
        </div>
      ) : (
        <>
          <button className="neben" onClick={() => setFrage("abmelden")}>
            Auf diesem Handy abmelden
          </button>
          <button className="neben" onClick={() => setFrage("loeschen")}>
            Konto löschen
          </button>
        </>
      )}
      <Fehler text={fehler} />
    </section>
  )
}
