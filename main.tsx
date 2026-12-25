import { useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Map, Marker, setWorkerUrl, NavigationControl, ScaleControl, type LngLatBoundsLike } from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import "./style.css"

setWorkerUrl(workerUrl)

const valley: LngLatBoundsLike = [-2.16, 53.68, -1.87, 53.79]
type Layer = { id: string, name: string, available: boolean }

function Atlas() {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<Map | null>(null)
  const [layers, setLayers] = useState<Layer[]>()
  const [issue, setIssue] = useState("")
  const [ready, setReady] = useState(false)
  const [apiError, setApiError] = useState(false)

  useEffect(() => {
    fetch("/api/v1/layers").then(response => {
      if (!response.ok) throw Error()
      return response.json()
    }).then(setLayers).catch(() => setApiError(true))

    try {
      const view = new Map({
        container: container.current!,
        style: "https://tiles.openfreemap.org/styles/positron",
        bounds: valley,
        fitBoundsOptions: { padding: 32 },
        attributionControl: { compact: false }
      })
      map.current = view
      // Approximate town centres for orientation only.
      const places: [string, number, number][] = [
        ["Todmorden", -2.098, 53.714],
        ["Hebden Bridge", -2.013, 53.742],
        ["Luddenden Foot", -1.944, 53.719]
      ]
      for (const [name, lon, lat] of places) {
        const label = document.createElement("span")
        label.className = "place"
        label.textContent = name
        new Marker({ element: label, anchor: "bottom" })
          .setLngLat([lon, lat]).addTo(view)
      }
      view.addControl(new NavigationControl({ showCompass: false }))
      view.addControl(new ScaleControl(), "bottom-left")
      view.on("error", () => setIssue("Some map data could not load. Check your connection and reload."))
      view.on("load", () => setReady(true))
      return () => view.remove()
    } catch {
      setIssue("Map unavailable. Check browser WebGL support and reload.")
    }
  }, [])

  return <main>
    <header>
      <strong><span aria-hidden="true">◈</span> Omnidash</strong>
      <h1>Upper Calder Valley</h1>
      <button onClick={() => map.current?.fitBounds(valley, { padding: 32 })}>Reset view</button>
    </header>
    <section aria-label="Valley map">
      <div ref={container} className="map" />
      <details>
        <summary>Layers</summary>
        {apiError ? <p>Catalogue unavailable. Start the API and reload.</p> :
          layers?.map(layer => <div className="row" key={layer.id}>
            {layer.name}<small>{layer.available ? "Base" : "Planned"}</small>
          </div>) ?? <p>Loading catalogue…</p>}
      </details>
      {(issue || !ready) && <aside role="status">{issue || "Loading map…"}</aside>}
    </section>
  </main>
}

createRoot(document.getElementById("root")!).render(<Atlas />)
