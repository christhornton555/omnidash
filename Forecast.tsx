import { useEffect, useState } from "react"
import { Marker, type Map, type MapMouseEvent } from "maplibre-gl"

export type Point = [number, number]
type Hour = {
  valid_at: string
  temperature_c: number | null
  wind_mph: number | null
  precipitation_mm: number | null
}
type Data = { grid: Point, hours: Hour[], retrieved_at: string, stale: boolean }

const uk = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", weekday: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short"
})
const format = (stamp: string) => uk.format(new Date(stamp))
const display = (value: number | null) => value === null ? "—" : value.toFixed(1)

type Props = { point: Point, map: Map | null, select: (p: Point) => void, close: () => void }

export function Forecast({point, map, select, close}: Props) {
  const lon = point[0].toFixed(2)
  const lat = point[1].toFixed(2)
  const [data, setData] = useState<Data>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [selected, setSelected] = useState<string>()

  useEffect(() => {
    if (!map) return
    const marker = new Marker({color: "#008b81", scale: 0.78}).setLngLat(point).addTo(map)
    function pick(event: MapMouseEvent) {
      const location = event.lngLat.wrap()
      select([location.lng, location.lat])
    }
    map.on("click", pick)
    return () => {
      marker.remove()
      map.off("click", pick)
    }
  }, [map, point, select])

  useEffect(() => {
    const controller = new AbortController()
    async function refresh() {
      try {
        const response = await fetch(`/api/v1/forecast?lat=${lat}&lon=${lon}`, {signal: AbortSignal.any([controller.signal, AbortSignal.timeout(35000)])})
        if (!response.ok) throw Error()
        const next: Data = await response.json()
        if (!next.hours?.length) throw Error()
        if (!controller.signal.aborted) {
          setData(next)
          setFailed(false)
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    const start = setTimeout(refresh, 250)
    const timer = setInterval(refresh, 5 * 60_000)
    return () => {
      clearTimeout(start)
      clearInterval(timer)
      controller.abort()
    }
  }, [lat, lon, retry])

  const index = Math.max(0, data?.hours.findIndex(h => h.valid_at === selected) ?? 0)
  const hour = data?.hours[index]
  return <article className="forecast" aria-label="Hourly forecast">
    <button className="close" aria-label="Close forecast" onClick={close}>×</button>
    <b>Hourly forecast</b>
    <small>Tap the map to move the pin</small>
    {failed ? <div role="alert">Forecast unavailable. <button onClick={() => {
      setFailed(false)
      setData(undefined)
      setRetry(n => n + 1)
    }}>Retry</button></div> : data && hour ? <>
      <div className="when">{format(hour.valid_at)}</div>
      <div className="metrics">
        <div><small>Temp · °C</small>{display(hour.temperature_c)}</div>
        <div><small>Wind · mph</small>{display(hour.wind_mph)}</div>
        <div><small>Precip · mm</small>{display(hour.precipitation_mm)}</div>
      </div>
      <small>Precipitation in the hour ending at this time</small>
      <input aria-label="Forecast hour" type="range" min="0" max={data.hours.length - 1}
        value={index} aria-valuetext={format(hour.valid_at)}
        onChange={event => setSelected(data.hours[Number(event.target.value)].valid_at)} />
      <div className="ends"><small>{format(data.hours[0].valid_at)}</small>
        <small>{format(data.hours[data.hours.length - 1].valid_at)}</small></div>
      <small role="status">{data.stale && <strong>Stale · </strong>}Retrieved {format(data.retrieved_at)}</small>
      <small>Model grid {data.grid[1].toFixed(3)}°, {data.grid[0].toFixed(3)}°</small>
    </> : <div role="status">Loading forecast…</div>}
    <small>Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></small>
  </article>
}
