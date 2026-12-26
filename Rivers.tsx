import { useEffect, useRef, useState } from "react"
import { Marker, type Map } from "maplibre-gl"

type Station = {
  id: string
  geometry: { coordinates: [number, number] }
  properties: { name: string, url: string }
}
type Reading = {
  status: "recent" | "stale" | "unavailable"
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

export function Rivers({map, close}: {map: Map | null, close: () => void}) {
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
      button.className = "gauge " + (reading?.status ?? "pending")
      button.title = site.properties.name + " · " + value(reading) +
        (reading?.status === "stale" ? " · stale" : "")
      button.setAttribute("aria-label", button.title)
      button.setAttribute("aria-pressed", String(site.id === selected))
      button.textContent = reading?.status === "unavailable" ? "?" :
        reading?.status === "stale" ? "!" : reading ? "≈" : "…"
      button.onclick = event => { event.stopPropagation(); inspect(site.id) }
      return new Marker({element: button}).setLngLat(site.geometry.coordinates).addTo(map)
    })
    return () => { markers.forEach(marker => marker.remove()) }
  }, [map, sites, selected, results])

  return <div className="river">
    <details ref={panel}>
      <summary>River Calder · {failed ? "Offline" : sites ? sites.length + (sites.length === 1 ? " gauge" : " gauges") + " in view" : "Loading…"}</summary>
      <div className="river-body">
        {failed ? <button onClick={() => restart(n => n + 1)}>Retry stations</button> :
          sites?.length === 0 ? "No supported gauges in view. Reset to the valley." :
          active ? <>
            <button onClick={() => select("")}>‹ All in view</button>
            <h2>{active.properties.name}</h2>
            <b className="level">{value(observation)}</b>
            {observation?.status === "stale" && <b> · Stale</b>}
            {observation?.observed_at && <small>Observed {clock.format(new Date(observation.observed_at))}</small>}
            {observation?.retrieved_at && <small>Retrieved {clock.format(new Date(observation.retrieved_at))}</small>}
            {observation?.status === "unavailable" && <small>Retrying automatically</small>}
            <small>Height above the local gauge datum. Each station has its own reference level.</small>
            <a href={active.properties.url} target="_blank" rel="noreferrer">View station on GOV.UK ↗</a>
          </> : sites?.map(site => <button key={site.id} className="station" onClick={() => inspect(site.id)}>
            <span>{site.properties.name}</span><b>{results[site.id]?.status === "stale" && "Stale · "}{value(results[site.id])}</b>
          </button>)}
        <small>This uses <a href="https://environment.data.gov.uk/flood-monitoring/doc/reference"
          target="_blank" rel="noreferrer">Environment Agency flood and river level data from the real-time data API (Beta)</a>.</small>
        <button onClick={close}>Hide river levels</button>
      </div>
    </details>
  </div>
}
