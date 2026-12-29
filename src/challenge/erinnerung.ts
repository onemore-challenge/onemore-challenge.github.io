const APP = "https://onemore-challenge.github.io/"
const TITEL = "One More: Liegestütze"
const REGEL = "RRULE:FREQ=DAILY;UNTIL=20271231T235959"

/** 5:00 bis 22:30 Uhr, alle halbe Stunde. */
export const ZEITEN = Array.from(
  { length: 36 },
  (_, i) => `${String(5 + (i >> 1)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`
)

/** Ohne Zeitzone: Es gilt immer die Uhrzeit des Handys. */
const zeitpunkt = (zeit: string, plusMinuten = 0) => {
  const [h, m] = zeit.split(":").map(Number)
  return `20270101T${String(h).padStart(2, "0")}${String(m + plusMinuten).padStart(2, "0")}00`
}

export const dateiname = (zeit: string) => `erinnerung/${zeit.replace(":", "-")}.ics`

/** Kalenderdatei mit einem täglichen Termin bis zum Jahresende. */
export const kalender = (zeit: string) =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//One More//DE",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:one-more-${zeit.replace(":", "")}@onemore-challenge.github.io`,
    "DTSTAMP:20261228T000000Z",
    `DTSTART:${zeitpunkt(zeit)}`,
    "DURATION:PT10M",
    REGEL,
    `SUMMARY:${TITEL}`,
    `DESCRIPTION:${APP}`,
    `URL:${APP}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${TITEL}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n")

export const googleLink = (zeit: string) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: TITEL,
    details: APP,
    dates: `${zeitpunkt(zeit)}/${zeitpunkt(zeit, 10)}`,
    recur: REGEL,
  })}`
