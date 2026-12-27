import { useEffect, useRef, useState } from "react"
import { addProtocol, removeProtocol, type Map as AtlasMap } from "maplibre-gl"

type Frame = { time: number, path: string }
type Catalogue = { frames: Frame[], stale: boolean }
const stamp = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", weekday: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short"
})
const label = (frame: Frame) => stamp.format(frame.time * 1000)
const mask = "rain-coverage"

// Keep a short playback loop in memory. Ignore arbitrary hosts and paths.
function tileLoader() {
  const cache = new Map<string, ArrayBuffer>()
  addProtocol("omnirain", async ({url}, controller) => {
    const path = url.slice("omnirain://tiles".length)
    if (!/^\/v2\/(radar\/[\w-]+|coverage\/0)\/512\/[0-7]\/\d+\/\d+\/(0|2)\/[01]_0\.png$/.test(path))
      throw Error("Invalid radar tile")
    let data = cache.get(path)
    if (!data) {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(25000)])
      {
        const res = await fetch("https://tilecache.rainviewer.com" + path, {signal})
        if (!res.ok) throw Error("Radar tile unavailable")
        data = await res.arrayBuffer()
        if (cache.size >= 96) cache.delete(cache.keys().next().value!)
        cache.set(path, data)
      }
    }
    return {data: data.slice(0)}
  })
  return () => { removeProtocol("omnirain"); cache.clear() }
}

function remove(map: AtlasMap, id: string) {
  if (map.getLayer(id)) map.removeLayer(id)
  if (map.getSource(id)) map.removeSource(id)
}

function add(map: AtlasMap, id: string, path: string, coverage = false) {
  const before = map.getStyle().layers.find(layer => layer.type === "symbol")?.id
  map.addSource(id, {
    type: "raster", tileSize: 512, maxzoom: 7,
    tiles: ["omnirain://tiles" + path + "/512/{z}/{x}/{y}/" + (coverage ? "0/0_0" : "2/1_0") + ".png"]
  })
  map.addLayer({
    id, source: id, type: "raster",
    paint: {
      "raster-opacity": coverage ? .6 : .0001, "raster-fade-duration": 0,
      "raster-opacity-transition": {duration: 0, delay: 0},
      ...(coverage ? {"raster-brightness-min": .46, "raster-brightness-max": .46} : {})
    }
  }, before)
}

export function Radar({map, close}: {map: AtlasMap, close: () => void}) {
  const [catalogue, setCatalogue] = useState<Catalogue>()
  const [retry, setRetry] = useState(0)
  const [style, setStyle] = useState(0)
  const [selected, select] = useState<number>()
  const [shown, show] = useState<Frame>()
  const [playing, play] = useState(false)
  const [failure, fail] = useState("")
  const [opacity, setOpacity] = useState(65)
  const visible = useRef("")
  const frames = catalogue?.frames ?? []
  const pos = frames.findIndex(f => f.time === selected)
  const index = pos < 0 ? frames.length - 1 : pos
  const frame = frames[index]

  useEffect(tileLoader, [])
  useEffect(() => {
    const controller = new AbortController()
    let timer: number
    async function refresh() {
      try {
        const response = await fetch("/api/v1/radar/frames", {signal: AbortSignal.any([controller.signal, AbortSignal.timeout(35000)])})
        if (!response.ok) throw Error()
        const next: Catalogue = await response.json()
        if (!next.frames?.length) throw Error()
        if (!controller.signal.aborted) {
          setCatalogue(next)
          timer = window.setTimeout(refresh, next.stale ? 60000 : 600000)
        }
      } catch {
        if (!controller.signal.aborted) {
          setCatalogue(undefined)
          play(false)
          fail("Radar feed unavailable")
        }
      }
    }
    refresh()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [retry])

  useEffect(() => {
    function reload() { setStyle(n => n + 1) }
    map.on("style.load", reload)
    map.resize()
    return () => {
      map.off("style.load", reload)
      if (visible.current) remove(map, visible.current)
      remove(map, mask)
      requestAnimationFrame(() => map.resize())
    }
  }, [map])

  useEffect(() => {
    if (!frame || failure) {
      if (visible.current) remove(map, visible.current)
      remove(map, mask)
      visible.current = ""
      show(undefined)
      return
    }
    const id = "rain-" + frame.time
    let cancelled = false
    let timer = 0
    function error() {
      if (cancelled) return
      play(false)
      fail("Radar tiles unavailable")
    }
    const listener = map.on("error", e => {
      if ('sourceId' in e && (e.sourceId === id || e.sourceId === mask)) error()
    })
    function check() {
      if (cancelled || !map.getSource(id) || !map.getSource(mask)) return
      if (!map.isSourceLoaded(id) || !map.isSourceLoaded(mask)) {
        timer = window.setTimeout(check, 90)
        return
      }
      if (visible.current && visible.current !== id) remove(map, visible.current)
      visible.current = id
      show(frame)
    }
    const deadline = window.setTimeout(() => {
      if (!cancelled && visible.current !== id) error()
    }, 32000)
    if (map.isStyleLoaded() || map.getLayer(mask) || map.getStyle()?.layers?.length) {
      if (!map.getSource(mask)) add(map, mask, "/v2/coverage/0", true)
      if (!map.getSource(id)) add(map, id, frame.path)
      timer = window.setTimeout(check, 100)
    }
    return () => {
      cancelled = true
      clearTimeout(timer)
      clearTimeout(deadline)
      listener.unsubscribe()
      if (visible.current !== id) remove(map, id)
    }
  }, [map, frame, style, failure])

  useEffect(() => {
    if (shown && map.getLayer(visible.current))
      map.setPaintProperty(visible.current, "raster-opacity", opacity / 100)
  }, [map, shown, opacity, style])

  useEffect(() => {
    if (!playing || !shown || shown.time !== frame?.time) return
    const timer = setTimeout(() => select(frames[(index + 1) % frames.length].time),
      index === frames.length - 1 ? 1500 : 700)
    return () => clearTimeout(timer)
  }, [playing, shown, frame, frames, index])

  const loading = !shown || shown.time !== frame?.time
  return <footer className="radar" aria-label="Rain radar">
    <div className="radar-controls">
      {failure ? <><b role="alert">{failure}</b><button onClick={() => {
        fail(""); setCatalogue(undefined); select(undefined); setRetry(n => n + 1)
      }}>Retry</button></> : <>
        <button disabled={frames.length < 2} onClick={() => {
          if (!playing && index === frames.length - 1) select(frames[0].time)
          if (playing && shown) select(shown.time)
          play(!playing)
        }}>{playing ? "Pause" : "Play"}</button>
        <b>{shown ? label(shown) : "Loading…"}{loading && shown ? " …" : ""}</b>
        <input aria-label="Radar frame" type="range" min={0} max={Math.max(0,frames.length - 1)}
          value={Math.max(0,index)} disabled={frames.length < 2} aria-valuetext={frame && label(frame)}
          onChange={e => {play(false); select(frames[Number(e.target.value)].time)}} />
        <button disabled={!frame} onClick={() => {play(false); select(undefined)}}>Latest</button>
        <label>Opacity <input type="range" min="0" max="100" value={opacity}
          onChange={e => setOpacity(Number(e.target.value))}/></label>
      </>}
      <button aria-label="Close radar" onClick={close}>×</button>
    </div>
    <div className="radar-info">
      <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">Weather data by RainViewer</a>
      {catalogue?.stale && <strong>Stale feed</strong>}
      <span>Radar frame time · grey = no coverage</span>
      <span>Other layers keep their own times</span>
    </div>
  </footer>
}
