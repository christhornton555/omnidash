import { Radar } from "./Radar"
import { Rivers } from "./Rivers"
import { useEffect, useRef, useState } from "react"
import { Forecast, type Point } from "./Forecast"
import { createRoot } from "react-dom/client"
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Map, setWorkerUrl, NavigationControl, ScaleControl, type LngLatBoundsLike } from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import "./style.css"

setWorkerUrl(workerUrl)

const valley: LngLatBoundsLike = [-2.16, 53.68, -1.87, 53.79]
type Layer = { id: string, name: string, available: boolean }

const themeKey = "omnidash.theme"
function initialDarkMode() {
  try {
    const saved = localStorage.getItem(themeKey)
    if (saved) return saved === "dark"
  } catch { /* Storage may be disabled. */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
}

function styleUrl(dark: boolean) {
  return "https://tiles.openfreemap.org/styles/" + (dark ? "dark" : "positron")
}

function Atlas() {
  const [dark, setDark] = useState(initialDarkMode)
  const [radar, setRadar] = useState(false)
  const [rise, setRise] = useState(false)
  const [rivers, setRivers] = useState(false)
  const [point, setPoint] = useState<Point | null>(null)
  const menu = useRef<HTMLDetailsElement>(null)
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<Map | null>(null)
  const [layers, setLayers] = useState<Layer[]>()
  const [issue, setIssue] = useState("")
  const [ready, setReady] = useState(false)
  const [apiError, setApiError] = useState(false)

  useEffect(() => {
    fetch("/api/v1/layers", {signal: AbortSignal.timeout(15000)}).then(response => {
      if (!response.ok) throw Error()
      return response.json()
    }).then(setLayers).catch(() => setApiError(true))

    try {
      const view = new Map({
        container: container.current!,
        style: styleUrl(dark),
        bounds: valley,
        fitBoundsOptions: { padding: 32 },
        attributionControl: { compact: false }
      })
      map.current = view
      view.addControl(new NavigationControl({ showCompass: false }))
      view.addControl(new ScaleControl(), "bottom-left")
      view.on("error", event => {
        if (!String("sourceId" in event ? event.sourceId : "").startsWith("rain-"))
          setIssue("Some map data could not load. Check your connection and reload.")
      })
      view.on("load", () => setReady(true))
      return () => view.remove()
    } catch {
      setIssue("Map unavailable. Check browser WebGL support and reload.")
    }
  }, [])

  const [locating, setLocating] = useState(false)
  const [message, setMessage] = useState("")
  const locationRequest = useRef(0)

  function locate() {
    const id = ++locationRequest.current
    setMessage("")
    function failed() {
      if (locationRequest.current !== id) return
      setLocating(false)
      setMessage("Location unavailable. Pan the map or tap it with Forecast enabled.")
    }
    if (!navigator.geolocation) return failed()
    setLocating(true)
    navigator.geolocation.getCurrentPosition(({coords}) => {
      if (locationRequest.current !== id) return
      setLocating(false)
      map.current?.jumpTo({center: [coords.longitude, coords.latitude], zoom: 12})
      if (menu.current) menu.current.open = false
    }, failed, {timeout: 10000})
  }

  function toggleTheme() {
    const next = !dark
    setDark(next)
    setIssue("")
    map.current?.setStyle(styleUrl(next), { diff: false })
    try {
      localStorage.setItem(themeKey, next ? "dark" : "light")
    } catch { /* Keep the choice in memory for this session. */ }
  }

  return <main className={dark ? "dark" : "light"}>
    <header>
      <strong><span aria-hidden="true">◈</span> Omnidash</strong>
      <h1>Upper Calder Valley</h1>
      <button className="theme" onClick={toggleTheme}>{dark ? "Light mode" : "Dark mode"}</button>
      <button onClick={() => {
        locationRequest.current++
        setLocating(false)
        setMessage("")
        map.current?.fitBounds(valley, { padding: 32 })
      }}>Reset view</button>
    </header>
    <section aria-label="Valley map">
      <div ref={container} className="map" />
      {point && <Forecast key={point.join(",")} point={point} map={map.current}
        select={setPoint} close={() => setPoint(null)} />}
      {(rivers || rise) && <Rivers levels={rivers} rise={rise} map={map.current} close={() => setRivers(false)} />}
      <details ref={menu}>
        <summary>Layers</summary>
        {apiError ? <p>Catalogue unavailable. Start the API and reload.</p> :
          layers?.map(layer => <div className="row" key={layer.id}>
            {layer.id === "radar" && layer.available ?
              <label className="switch">{layer.name}
                <input type="checkbox" checked={radar} onChange={event => {
                  setRadar(event.target.checked)
                  if (menu.current) menu.current.open = false
                }} />
              </label> : layer.id === "rise" && layer.available ?
              <label className="switch">{layer.name}
                <input type="checkbox" checked={rise} onChange={event => {
                  setRise(event.target.checked)
                  if (menu.current) menu.current.open = false
                }} />
              </label> : layer.id === "levels" && layer.available ?
              <label className="switch">River levels
                <input type="checkbox" checked={rivers} onChange={event => {
                  setRivers(event.target.checked)
                  if (menu.current) menu.current.open = false
                }} />
              </label> : layer.id === "forecast" && layer.available ?
              <label className="switch">Forecast
                <input type="checkbox" checked={!!point} onChange={event => {
                  if (event.target.checked) {
                    const center = map.current?.getCenter().wrap()
                    setPoint(center ? [center.lng, center.lat] : [-2.01, 53.74])
                    if (menu.current) menu.current.open = false
                  } else setPoint(null)
                }} />
              </label> : <>{layer.name}<small>{layer.available ? "Base" : "Planned"}</small></>}
          </div>) ?? <p>Loading catalogue…</p>}
        <div className="location">
          <button disabled={!ready || locating} onClick={locate}>{locating ? "Locating…" : "Centre on my location"}</button>
          <small role="status">{message || "Once only. Map and radar providers see the area viewed. Forecast pin stays put."}</small>
        </div>
      </details>
      {(issue || !ready) && <aside role="status">{issue || "Loading map…"}</aside>}
    </section>
    {radar && map.current && <Radar map={map.current} close={() => setRadar(false)} />}
  </main>
}

createRoot(document.getElementById("root")!).render(<Atlas />)
