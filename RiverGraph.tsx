import { useEffect, useState } from "react"

type History = { end: number, points: [number, number][], stale: boolean }
const span = 5 * 86400
const uk = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short"
})
const day = new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/London", weekday: "short"})

export function RiverGraph({station}: {station: string}) {
  const [data, setData] = useState<History>()
  const [failed, setFailed] = useState(false)
  const [cursor, setCursor] = useState<number>()
  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    let timer: number
    async function refresh() {
      try {
        const response = await fetch("/api/v1/river-levels/" + station + "/history", {signal: AbortSignal.any([signal, AbortSignal.timeout(35000)])})
        if (!response.ok) throw Error()
        const next: History = await response.json()
        if (!next.points?.length) throw Error()
        if (!signal.aborted) {
          setData(next)
          setCursor(undefined)
          setFailed(false)
        }
      } catch {
        if (!signal.aborted) setFailed(true)
      }
      if (!signal.aborted) timer = window.setTimeout(refresh, 60000)
    }
    refresh()
    return () => {controller.abort(); clearTimeout(timer)}
  }, [station])

  if (failed || !data) return <small role="status">{failed ? "History unavailable · retrying" : "Loading history…"}</small>
  const {points, end} = data
  const start = end - span
  const heights = points.map(p => p[1])
  const low = Math.floor(Math.min(...heights) * 100) / 100
  const high = Math.max(low + .01, Math.ceil(Math.max(...heights) * 100) / 100)
  const x = (time: number) => 36 + (time - start) * 222 / span
  const y = (level: number) => 74 - (level - low) * 64 / (high - low)
  const line = points.map(([t, v], i) =>
    (i && t - points[i - 1][0] <= 900 ? "L" : "M") + x(t) + " " + y(v)).join(" ")
  const index = cursor ?? points.length - 1
  const [time, level] = points[index]
  const label = uk.format(time * 1000) + " · " + level.toFixed(3) + " m"
  return <div className="river-graph">
    <small>{data.stale ? "Stale · " : ""}Observed · 5 days · m</small>
    <svg viewBox="0 0 264 96" role="img" aria-label="Five days of measured river height in metres">
      {[low, high].map(v => <g key={v}>
        <text x="0" y={y(v)+4}>{v.toFixed(2)}</text>
        <path d={`M36 ${y(v)}H258`} stroke="currentColor" opacity=".25"/>
      </g>)}
      {[0,1,2,3,4,5].map(i => <text key={i} x={x(start + i * 86400)}
        y="91" textAnchor={i === 5 ? "end" : "middle"}>{day.format((start + i * 86400)*1000)}</text>)}
      <path d={line} stroke="currentColor" fill="none" strokeWidth="1.6"/>
      <circle cx={x(time)} cy={y(level)} r="3.5" fill="currentColor"/>
    </svg>
    <input type="range" aria-label="Inspect recorded heights" aria-valuetext={label}
      min={0} max={points.length-1} value={index} onChange={e => setCursor(Number(e.target.value))}/>
    <small>{label}</small>
  </div>
}
