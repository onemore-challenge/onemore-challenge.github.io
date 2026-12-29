/** Öffentlich sichtbar. Name und Anschrift hier nur eintragen, wenn sie wirklich im Netz stehen sollen. */
const KONTAKT = "https://github.com/onemore-challenge/onemore-challenge.github.io/issues"

export function DatenschutzSeite({ onZurueck }: { onZurueck: () => void }) {
  return (
    <main className="blatt datenschutz">
      <button className="neben links" onClick={onZurueck}>
        Zurück
      </button>
      <h1>Kontakt und Datenschutz</h1>
      <section>
        <h2>Wer steckt dahinter?</h2>
        <p>
          One More ist ein privates, kostenloses Projekt ohne Werbung. Am schnellsten erreichst du mich in der App über das Zahnrad oben rechts mit „Feedback geben“. Ohne Konto geht es{" "}
          <a href={KONTAKT} target="_blank" rel="noreferrer">
            über GitHub
          </a>
          . Was du dort schreibst, ist öffentlich.
        </p>
      </section>
      <section>
        <h2>Die Kamera</h2>
        <p>Das Kamerabild wird nur auf deinem Handy ausgewertet. Es wird nicht gespeichert und nicht verschickt.</p>
      </section>
      <section>
        <h2>Was online gespeichert wird</h2>
        <ul className="schritte">
          <li>Benutzername, Passwort (verschlüsselt, niemand kann es lesen) und wann du dich angemeldet hast</li>
          <li>Starttag, Liegestütze je Satz mit Uhrzeit und Dauer, frühere Versuche, Rekorde und gutgeschriebene Tage</li>
          <li>deine Challenges und Gruppen und wen du heute anfeuerst</li>
          <li>dein Feedback mit Handytyp, Browser und App-Version</li>
          <li>für eine Viertelstunde falsche Anmeldeversuche, damit niemand Passwörter durchprobiert</li>
        </ul>
        <p>Das alles braucht die App für dein Konto, die Rangliste und die Challenges. Für Werbung wird nichts genutzt oder weitergegeben.</p>
      </section>
      <section>
        <h2>Wer was sieht</h2>
        <p>
          Alle mit einem Konto sehen deinen Benutzernamen, deine Serie, deine Zahlen für Tag, Woche, Monat und gesamt, deinen besten Satz, deine Ergebnisse in den Challenges, ob du heute fertig oder ausgeschieden bist und ob dir ein Tag gutgeschrieben wurde. Eine Gruppe sieht nur, wer drin ist oder die Einladung hat. Deinen Zuruf sieht nur, wer ihn bekommt. Dein Feedback liest nur, wer sich um die App kümmert.
        </p>
      </section>
      <section>
        <h2>Wo die Daten liegen</h2>
        <p>Der Online-Speicher läuft bei Supabase, die Seite liegt bei GitHub. Beide sehen beim Aufrufen technisch bedingt deine IP-Adresse. Auf deinem Handy merkt sich der Browser deinen Stand und deine Anmeldung. Trägst du dein Körpergewicht ein, bleibt es nur dort: Es wird nicht verschickt, und niemand sonst sieht es. Cookies nutzt die App nicht.</p>
      </section>
      <section>
        <h2>Löschen und Fragen</h2>
        <p>
          In den Einstellungen (Zahnrad oben rechts) löschst du dein Konto mit allen Daten jederzeit selbst. Bis dahin bleiben sie gespeichert. Du kannst auch fragen, was über dich gespeichert ist, oder es berichtigen lassen. Beschweren kannst du dich bei einer Datenschutzbehörde.
        </p>
      </section>
    </main>
  )
}
