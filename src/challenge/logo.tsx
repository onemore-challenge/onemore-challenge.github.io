import { PLUS, WORT, ZEICHEN } from "./logo-pfade"

/** Das O mit dem Plus. */
export function Zeichen() {
  return (
    <svg className="zeichen" viewBox="355 325 582 420" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d={ZEICHEN} />
      <path className="plus" d={PLUS} />
    </svg>
  )
}

export function Kopf({ children }: { children?: React.ReactNode }) {
  return (
    <header className="kopf">
      <span role="img" aria-label="One More">
        <Zeichen />
        <svg className="wort" viewBox="112 800 1030 130" aria-hidden="true">
          <path fill="currentColor" fillRule="evenodd" d={WORT} />
        </svg>
      </span>
      {children}
    </header>
  )
}

const ZAEHNE = [0, 45, 90, 135, 180, 225, 270, 315]
export function Zahnrad() {
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden="true">
      <circle r="5.6" fill="none" stroke="currentColor" strokeWidth="3.6" />
      {ZAEHNE.map((w) => (
        <path key={w} fill="currentColor" d="M-2.3-6.6-1.6-10.6H1.6L2.3-6.6Z" transform={`rotate(${w})`} />
      ))}
    </svg>
  )
}
