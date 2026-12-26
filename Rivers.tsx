import { RiverGraph } from "./RiverGraph"
import { useEffect, useRef, useState } from "react"
import { Marker, type Map } from "maplibre-gl"

type Station = {
  id: string
  geometry: { coordinates: [number, number] }
  properties: { name: string, url: string, river: string, normal_top_m: number,
    red_above_m: number, property_m: number | null, record_m: number }
}
type Reading = {
  status: "recent" | "stale" | "unavailable"
  trend?: 'rising' | 'falling' | 'steady' | null
  band?: 'green' | 'amber' | 'red' | null
  level: number | null
  observed_at: string | null
  retrieved_at: string | null
}
const endpoint = "/api/v1/river-levels"
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", day: "numeric", month: "short",
  hour: "2-digit", minute: "2-digit", timeZoneName: "short"
})
const value = (r?: Reading) => r?.level != null ? r.level.toFixed(3) + " m" :
  r ? "Unavailable" : "Loading…"

const arrows = { rising: "↑", falling: "↓", steady: "→" }
const arrow = (r?: Reading) => r?.trend ? arrows[r.trend] + " " : ""

function description(site: Station, reading?: Reading) {
  if (!reading || reading.level == null) return "Awaiting data"
  if (reading.status === "stale") return "Stale"
  if (site.properties.property_m == null && reading.band === "red") return "Above custom limit"
  return reading.band === "red" ? "Above property threshold" :
    reading.band === "amber" ? "Above normal" : "At or below normal top"
}

export function Rivers({map, close}: {map: Map | null, close: () => void}) {
  const [open, setOpen] = useState(false)
  const [sites, setSites] = useState<Station[]>()
  const [results, setResults] = useState<Record<string, Reading>>({})
  const [failed, setFailed] = useState(false)
  const [selected, select] = useState("")
  const [retry, restart] = useState(0)
  const panel = useRef<HTMLDetailsElement>(null)
  const active = sites?.find(site => site.id === selected)
  const observation = results[selected]

  function inspect(id: string) {
    select(id)
    if (panel.current) panel.current.open = true
  }

  useEffect(() => {
    if (!map) return
    const controller = new AbortController()
    const signal = controller.signal
    let timer: number
    async function locate() {
      try {
        const response = await fetch(endpoint, {signal})
        if (!response.ok) throw Error()
        const all: Station[] = (await response.json()).features
        if (signal.aborted) return
        function filter() {
          const bounds = map!.getBounds()
          const center = bounds.getCenter().lng
          const visible = all.filter(({geometry: {coordinates: [lon, lat]}}) =>
            bounds.contains([lon + 360 * Math.round((center - lon) / 360), lat]))
          setSites(previous => previous?.map(s => s.id).join() === visible.map(s => s.id).join()
            ? previous : visible)
          select(id => visible.some(s => s.id === id) ? id : "")
        }
        filter()
        map!.on("moveend", filter)
        signal.addEventListener("abort", () => { map!.off("moveend", filter) })
        setFailed(false)
      } catch {
        if (!signal.aborted) {
          setFailed(true)
          timer = window.setTimeout(locate, 60000)
        }
      }
    }
    locate()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [map, retry])

  useEffect(() => {
    if (!sites) return
    const controller = new AbortController()
    const signal = controller.signal
    async function update(site: Station) {
      let reading: Reading
      try {
        const response = await fetch(endpoint + "/" + site.id, {signal})
        if (!response.ok) throw Error()
        reading = await response.json()
      } catch {
        reading = {status: "unavailable", level: null, observed_at: null, retrieved_at: null}
      }
      if (!signal.aborted) setResults(old => ({...old, [site.id]: reading}))
    }
    function refresh() { sites?.forEach(update) }
    setResults({})
    refresh()
    const timer = setInterval(refresh, 60000)
    return () => { clearInterval(timer); controller.abort() }
  }, [sites])

  useEffect(() => {
    if (!map || !sites) return
    const markers = sites.map(site => {
      const button = document.createElement("button")
      const reading = results[site.id]
      button.className = "gauge " + (reading?.band ?? reading?.status ?? "pending")
      button.title = site.properties.name + " · " + value(reading) +
        (reading?.level != null ? " · " + description(site, reading) : "") + (reading?.trend ? " · " + reading.trend + " over 15 min" : "")
      button.setAttribute("aria-label", button.title)
      button.setAttribute("aria-pressed", String(site.id === selected))
      button.textContent = reading?.level != null ?
        (reading.status === "stale" ? "◷ " : arrow(reading)) + value(reading) : reading ? "—" : "…"
      button.onclick = event => { event.stopPropagation(); inspect(site.id) }
      return new Marker({element: button}).setLngLat(site.geometry.coordinates).addTo(map)
    })
    // Stagger neighbouring labels vertically and draw a stem to the true position.
    function layout() {
      if (!map) return
      const occupied: { x: number, y: number }[] = []
      const height = map.getContainer().clientHeight
      markers.forEach(marker => {
        const {x, y} = map.project(marker.getLngLat())
        const button = marker.getElement()
        const offsets = [0, -30, 30, -60, 60, -90, 90, -120, 120, -150, 150, -180, 180, -210, 210, -240, 240]
        const shift = offsets.find(d => y + d > 15 && y + d < height - 32 &&
          occupied.every(p => Math.abs(p.x - x) >= 84 || Math.abs(p.y - y - d) >= 29)) ?? 0
        occupied.push({x, y: y + shift})
        marker.setOffset([0, shift])
        button.style.zIndex = String(10 - Math.abs(shift) / 30)
        button.style.setProperty("--stem", Math.abs(shift) + "px")
        button.classList.toggle("below", shift > 0)
      })
    }
    layout()
    map.on("move", layout)
    return () => {
      map.off("move", layout)
      markers.forEach(marker => marker.remove())
    }
  }, [map, sites, selected, results])

  return <div className="river">
    <details ref={panel} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>Calder valley · {failed ? "Offline" : sites ? sites.length + (sites.length === 1 ? " gauge" : " gauges") + " in view" : "Loading…"}</summary>
      <div className="river-body">
        {failed ? <button onClick={() => restart(n => n + 1)}>Retry stations</button> :
          sites?.length === 0 ? "No supported gauges in view. Reset to the valley." :
          active ? <>
            <button onClick={() => select("")}>‹ All in view</button>
            <h2>{active.properties.name}</h2>
            <small>{active.properties.river} · local datum</small>
            <dl className="heights">
              <dt>{observation?.status === "stale" ? "Stale reading" : "Latest"}</dt>
              <dd className={observation?.band ?? ""}>{arrow(observation)}{value(observation)}</dd>
              <dt>Top of normal</dt><dd>{active.properties.normal_top_m.toFixed(2)} m</dd>
              <dt>{active.properties.property_m == null ?
                <span title="Omnidash estimate based on station heights, not an official flood threshold">Danger of flooding (estimated)</span>
                : "Property flood threshold"}</dt>
              <dd>{active.properties.property_m?.toFixed(2) ?? active.properties.red_above_m} m</dd>
              <dt>Record high</dt><dd>{active.properties.record_m.toFixed(2)} m</dd>
            </dl>
            <small>{description(active, observation)}
              {observation?.observed_at && <> · <time title={"Retrieved " + clock.format(new Date(observation.retrieved_at!))}>
                {clock.format(new Date(observation.observed_at))}</time></>}
            </small>
            {open && <RiverGraph key={active.id} station={active.id} />}
            <a href={active.properties.url} target="_blank" rel="noreferrer">Full GOV.UK graph ↗</a>
          </> : sites?.map(site => <button key={site.id} className="station" onClick={() => inspect(site.id)}>
            <span>{site.properties.name}</span><b className={results[site.id]?.band ?? ""}>{results[site.id]?.status === "stale" && "Stale · "}{arrow(results[site.id])}{value(results[site.id])}</b>
          </button>)}
        <small><a href="https://environment.data.gov.uk/flood-monitoring/doc/reference"
          title="This uses Environment Agency flood and river level data from the real-time data API (Beta)"
          target="_blank" rel="noreferrer">Environment Agency · real-time API (Beta)</a></small>
        <button onClick={close}>Hide river levels</button>
      </div>
    </details>
  </div>
}
