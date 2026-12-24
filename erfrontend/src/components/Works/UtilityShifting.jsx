import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft as ArrowLeftIcon, ChevronLeft, ChevronRight, Minus as MinusIcon, Plus as PlusIcon } from 'lucide-react'
import { mappls } from 'mappls-web-maps'
import Dashboard from '../Dashboard/Dashboard'
import { usePageTitle } from '../../context/PageTitleContext'
import { API_BASE_URL } from '../../config'
import './utility-shifting.css'

const errorText = (e) => e.response?.data?.error || e.response?.data?.message || e.message || 'Request failed'
const cacheKey = (projectId) => `utility-shifting-cache:${projectId}`

// project id: last part of the address (/utility-shifting/P01), else the one saved by the Works page
function resolveProjectId(pathname) {
  const last = pathname.split('/').filter(Boolean).pop()
  const id = last && last !== 'utility-shifting' ? last : sessionStorage.getItem('projectId')
  if (id) sessionStorage.setItem('projectId', id)
  return id
}

function cachedUtility(projectId) {
  if (!projectId) return null
  try { return JSON.parse(localStorage.getItem(cacheKey(projectId))) } catch { return null }
}

async function fetchUtility(projectId) {
  const params = { projectId }
  const get = (path) => axios.get(`${API_BASE_URL}${path}`, { params, withCredentials: true }).then((r) => r.data)
  // the page needs the utility data; the title is optional
  const [info, utility] = await Promise.allSettled(['/execution/project-info', '/utility-overview/data'].map(get))
  if (utility.status === 'rejected') throw utility.reason
  const u = utility.value
  if (!u?.summary || !Array.isArray(u.types) || !Array.isArray(u.points)) throw new Error('The server did not return the utility shifting data')
  const data = { ...u, projectName: info.value?.projectName ?? sessionStorage.getItem('projectName') ?? '' }
  try { localStorage.setItem(cacheKey(projectId), JSON.stringify(data)) } catch { /* ignore */ }
  return data
}

function useRamp(key, ms = 1300) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(1); return undefined }
    let raf
    let t0
    const step = (t) => {
      if (t0 == null) t0 = t
      const p = Math.min(1, (t - t0) / ms)
      setV(1 - Math.pow(1 - p, 3))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    setV(0)
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [key, ms])
  return v
}
function Count({ value, ramp, decimals = 0, suffix = '' }) {
  const n = value * ramp
  return <>{decimals ? n.toFixed(decimals) : fmt(Math.round(n))}{suffix}</>
}

const COLOR = { done: '#2fa850', prog: '#1456c0', ns: '#cfd6e2' }
const STATUS_KEY = { completed: 'done', 'in progress': 'prog' }
const statusKey = (v) => STATUS_KEY[String(v || '').toLowerCase()] || 'ns'
const STATUS_NAME = { done: 'Completed', prog: 'In progress', ns: 'Not started' }
const RING_R = 64
const RING_C = 2 * Math.PI * RING_R
const fmt = (v) => Number(v).toLocaleString('en-IN', { maximumFractionDigits: 0 })


const MAPPLS_TOKEN = process.env.REACT_APP_MAPPLS_TOKEN
const MAP_ID = 'us-mappls-map'
const MAP_TIMEOUT_MS = 20000
let mapSeq = 0 // every map gets its own element

// hides the Mappls SDK's own "is not defined" error (same guard as Execution Overview)
if (!window.__eoMapplsErrorGuard) {
  window.__eoMapplsErrorGuard = true
  window.addEventListener('error', (e) => {
    const source = `${e.filename || ''} ${e.error?.stack || ''}`
    if (source.includes('apis.mappls.com') && /is not defined/.test(e.message || '')) {
      e.stopImmediatePropagation()
      e.preventDefault()
    }
  }, true)
}

// one SDK shared with the other pages, so it is loaded only once
const sdk = window.__eoMapplsSdk || (window.__eoMapplsSdk = new mappls())
function loadSdk() {
  if (!window.__eoMapplsReady) {
    window.__eoMapplsReady = new Promise((resolve) => {
      const options = { map: true, version: '3.0' }
      if (process.env.REACT_APP_MAPPLS_LEGACY === 'true') options.auth = 'legacy'
      if (process.env.REACT_APP_MAPPLS_STYLE) options.style = process.env.REACT_APP_MAPPLS_STYLE
      sdk.initialize(MAPPLS_TOKEN, options, () => { window.__eoMapplsLoaded = true; resolve(sdk) })
    })
  }
  return window.__eoMapplsReady
}

function viewOf(pts, w = 1000, h = 400) {
  if (pts.length < 2) return { center: [24.8, 87.2], zoom: 8, bearing: 0 }
  const a = pts[0], z = pts[pts.length - 1]
  const k = Math.cos(((a.lat + z.lat) / 2) * Math.PI / 180)
  const dx = (z.lng - a.lng) * k, dy = z.lat - a.lat
  const heading = (Math.atan2(dx, dy) * 180) / Math.PI
  let bearing = Math.round(heading - 90)
  while (bearing > 180) bearing -= 360
  while (bearing <= -180) bearing += 360
  if (Math.abs(bearing) > 90) bearing += bearing > 0 ? -180 : 180
  const r = (bearing * Math.PI) / 180
  const uv = pts.map((p) => {
    const x = (p.lng - a.lng) * k, y = p.lat - a.lat
    return { u: x * Math.cos(r) - y * Math.sin(r), v: x * Math.sin(r) + y * Math.cos(r) }
  })
  const us = uv.map((p) => p.u), vs = uv.map((p) => p.v)
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs)
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2
  const x = cu * Math.cos(r) + cv * Math.sin(r), y = -cu * Math.sin(r) + cv * Math.cos(r)
  const zoomU = Math.log2((Math.max(w, 100) * 360) / (512 * Math.max((u1 - u0) / k, 0.0005)))
  const zoomV = Math.log2((Math.max(h, 100) * 360) / (512 * Math.max(v1 - v0, 0.0005)))
  return {
    center: [a.lat + y, a.lng + x / k],
    zoom: Math.max(3, Math.min(16, Math.min(zoomU, zoomV) - 0.4)),
    bearing,
  }
}

// The line is a layer of THIS map only (not sdk.Polyline), so it is destroyed with the map and cannot appear on another page
const LINES_ID = 'us-lines'
function drawLine(map, path) {
  const data = {
    type: 'FeatureCollection',
    features: path.length > 1
      ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: path.map((p) => [Number(p.lng), Number(p.lat)]) } }]
      : [],
  }
  try {
    const source = map.getSource(LINES_ID)
    if (source) { source.setData(data); return }
    map.addSource(LINES_ID, { type: 'geojson', data })
    map.addLayer({
      id: LINES_ID, type: 'line', source: LINES_ID,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#9aa7bd', 'line-width': 6, 'line-opacity': 0.85 },
    })
  } catch (err) { console.error('Utility alignment line could not be drawn:', err) }
}

// takes the markers off the map
function clearShapes(map, list) {
  list.forEach((o) => {
    try { sdk.removeLayer({ map, layer: o }) } catch { /* already removed */ }
    try { o.remove?.() } catch { /* already removed */ }
  })
}

function MapCard({ points }) {
  const [status, setStatus] = useState(MAPPLS_TOKEN ? 'loading' : 'no-token')
  const [hover, setHover] = useState(null)
  const [pin, setPin] = useState(null)
  const mapRef = useRef(null)
  const box = useRef(null)
  const canvas = useRef(null)
  const host = useRef(null)
  const [attempt, setAttempt] = useState(0)
  const shapes = useRef([])

  const allPts = useMemo(
    () => points.flatMap((s) => [{ lat: s.lat1, lng: s.lng1 }, { lat: s.lat2, lng: s.lng2 }]),
    [points],
  )
  const allRef = useRef(allPts)
  allRef.current = allPts

  const goHome = () => {
    const map = mapRef.current
    const el = host.current
    if (!map || !el) return
    const { center, zoom, bearing } = viewOf(allRef.current, el.clientWidth, el.clientHeight)
    try {
      map.resize()
      if (typeof map.setBearing === 'function') map.setBearing(bearing)
      map.setCenter({ lat: center[0], lng: center[1] })
      map.setZoom(zoom)
    } catch { /* map not ready */ }
  }
  const zoomBy = (d) => {
    const map = mapRef.current
    if (!map) return
    try { map.setZoom(map.getZoom() + d) } catch { /* map not ready */ }
  }

  useEffect(() => {
    if (!MAPPLS_TOKEN) return undefined
    let alive = true
    let loaded = false
    let ro = null
    let settle = null
    let hostEl = null
    const timer = setTimeout(() => {
      if (!alive || loaded) return
      if (!window.__eoMapplsLoaded) window.__eoMapplsReady = null
      if (attempt < 1) setAttempt((a) => a + 1)
      else setStatus('failed')
    }, MAP_TIMEOUT_MS)

    setStatus('loading')
    loadSdk().then((m) => {
      if (!alive || !canvas.current) return
      hostEl = document.createElement('div')
      hostEl.id = `${MAP_ID}-${++mapSeq}`
      hostEl.style.cssText = 'width:100%;height:100%'
      canvas.current.appendChild(hostEl)
      host.current = hostEl
      const { center, zoom, bearing } = viewOf(allRef.current)
      let map
      try {
        map = m.Map({ id: hostEl.id, properties: { center, zoom, bearing, zoomControl: false, location: false, clickableIcons: false } })
      } catch (err) { console.error('Mappls map could not be created:', err) }
      if (!map || typeof map.on !== 'function') {
        setStatus('failed')
        return
      }
      mapRef.current = map
      map.on('load', () => {
        loaded = true
        if (!alive) {
          try { map.remove() } catch { /* ignore */ }
          hostEl?.remove()
          return
        }
        setStatus('ready')
        ro = new ResizeObserver(() => { try { mapRef.current?.resize() } catch { /* ignore */ } })
        ro.observe(hostEl)
        settle = setTimeout(() => alive && goHome(), 150)
      })
    })

    return () => {
      alive = false
      clearTimeout(timer)
      clearTimeout(settle)
      ro?.disconnect()
      const map = mapRef.current
      clearShapes(map, shapes.current)
      shapes.current = []
      mapRef.current = null
      if (host.current === hostEl) host.current = null
      // a map still loading is removed after its load event; until then it is only hidden
      if (map && loaded) {
        try { map.remove() } catch { /* ignore */ }
        hostEl?.remove()
      } else if (hostEl) {
        hostEl.style.display = 'none'
      }
    }
  }, [attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (status === 'ready') goHome() }, [status, allPts]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPin(null); setHover(null) }, [points])

  useEffect(() => {
    const map = mapRef.current
    if (status !== 'ready' || !map) return
    clearShapes(map, shapes.current)
    shapes.current = []
    drawLine(map, points.length ? [
      { lat: points[0].lat1, lng: points[0].lng1 },
      ...points.map((p) => ({ lat: (Number(p.lat1) + Number(p.lat2)) / 2, lng: (Number(p.lng1) + Number(p.lng2)) / 2 })),
      { lat: points[points.length - 1].lat2, lng: points[points.length - 1].lng2 },
    ] : [])
    points.forEach((p, i) => {
      const color = COLOR[statusKey(p.status)]
      shapes.current.push(sdk.Marker({
        map,
        position: { lat: (p.lat1 + p.lat2) / 2, lng: (p.lng1 + p.lng2) / 2 },
        html: `<div class="us-mk" data-i="${i}" style="--c:${color}"></div>`,
        width: 16, height: 16,
      }))
    })
  }, [status, points])

  useEffect(() => {
    if (status !== 'ready') return undefined
    const el = host.current
    const holder = box.current
    if (!el || !holder) return undefined
    const idxOf = (t) => { const m = t.closest?.('.us-mk'); return m ? Number(m.dataset.i) : null }
    let down = null
    const onMove = (e) => {
      const i = idxOf(e.target)
      if (i == null) { setHover((h) => (h ? null : h)); return }
      const r = holder.getBoundingClientRect()
      setHover({ i, x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height })
    }
    const onLeave = () => setHover(null)
    const onDown = (e) => { down = { x: e.clientX, y: e.clientY } }
    const onClick = (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return
      const i = idxOf(e.target)
      if (i != null) {
        const r = holder.getBoundingClientRect()
        setPin((s) => (s && s.i === i ? null : { i, x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }))
      } else if (e.target.tagName === 'CANVAS') setPin(null)
    }
    el.addEventListener('mousemove', onMove)
    el.addEventListener('mouseleave', onLeave)
    el.addEventListener('mousedown', onDown)
    el.addEventListener('click', onClick)
    return () => {
      el.removeEventListener('mousemove', onMove)
      el.removeEventListener('mouseleave', onLeave)
      el.removeEventListener('mousedown', onDown)
      el.removeEventListener('click', onClick)
    }
  }, [status])

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      host.current?.querySelectorAll('.us-mk').forEach((m) => {
        const on = pin != null && Number(m.dataset.i) === pin.i
        m.classList.toggle('is-pin', on)
        if (m.parentElement) m.parentElement.style.zIndex = on ? '10' : ''
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [pin, status, points])

  const shown = pin || hover
  const p = shown ? points[shown.i] : null
  const popWidth = shown ? Math.min(640, shown.w - 16) : 0
  const popLeft = shown ? Math.max(8, Math.min(shown.x + 16, shown.w - popWidth - 8)) : 0
  const popTop = shown ? (shown.y > shown.h - 130 ? shown.y - 100 : shown.y + 18) : 0

  return (
    <section className="us-card">
      <div className="us-hd">
        <span className="us-hd__t">
          Utility Alignment Map
        </span>
        <span className="us-hd__h">Hover or click a dot for details.</span>
      </div>
      <div ref={box} className="us-map">
        <div ref={canvas} className="us-map__canvas" />

        {p && (
          <div className="us-pop" role="status" style={{ left: popLeft, top: popTop, width: popWidth }}>
            <div className="us-pop__g is-h"><div>Utility type</div><div>Utility category</div><div>Utility description</div><div>Impacted chainage</div><div>Location name</div><div>Affected structures</div></div>
            <div className="us-pop__g"><div>{p.utilityType}</div><div>{p.utilityCategory}</div><div>{p.utilityDescription}</div><div>{p.impactedChainage}</div><div>{p.locationName}</div><div>{p.affectedStructures}</div></div>
          </div>
        )}

        <div className="us-zoom">
          <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1)}><PlusIcon size={16} strokeWidth={2.6} aria-hidden="true" /></button>
          <button type="button" aria-label="Zoom out" onClick={() => zoomBy(-1)}><MinusIcon size={16} strokeWidth={2.6} aria-hidden="true" /></button>
          <button type="button" aria-label="Reset the map" onClick={() => { setPin(null); setHover(null); goHome() }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" /></svg>
          </button>
        </div>

        <div className="us-maplegend">
          <span className="us-key"><i style={{ background: COLOR.done }} />Completed</span>
          <span className="us-key"><i style={{ background: COLOR.prog }} />In progress</span>
          <span className="us-key"><i style={{ background: COLOR.ns }} />Not started</span>
        </div>

        {status === 'loading' && <p className="us-map__msg"><span>Loading map...</span></p>}
        {status === 'no-token' && (
          <p className="us-map__msg"><span>Map key missing. Add <code>REACT_APP_MAPPLS_TOKEN=your_key</code> to <code>.env.development</code> and restart <code>npm start</code>.</span></p>
        )}
        {status === 'failed' && (
          <p className="us-map__msg"><span style={{ pointerEvents: 'auto' }}>The map could not load. Check the Mappls key and that this address (for example localhost:3000) is allowed for it.{' '}
            <button type="button" onClick={() => { setStatus('loading'); setAttempt((a) => a + 1) }}>Retry</button></span></p>
        )}
      </div>
    </section>
  )
}


function KpiRow({ items, ramp }) {
  const ref = useRef(null)
  const [edge, setEdge] = useState({ l: false, r: false })
  const check = () => {
    const el = ref.current
    if (!el) return
    setEdge({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }
  useEffect(() => {
    check()
    const el = ref.current
    if (!el) return undefined
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [items])
  const go = (d) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <div className="us-kpis">
      {edge.l && <button type="button" className="us-kpis__a is-l" aria-label="Previous cards" onClick={() => go(-1)}><ChevronLeft size={18} strokeWidth={2.6} aria-hidden="true" /></button>}
      <div className="us-kpis__s" ref={ref} onScroll={check}>
        {items.map((k) => (
          <div key={k.label} className="us-kpi" style={{ '--k': k.color }}>
            <span className="us-kpi__l"><i />{k.label}</span>
            <b style={{ color: k.num }}><Count value={k.value} ramp={ramp} /></b>
            {k.sub && <small>{k.sub}</small>}
          </div>
        ))}
      </div>
      {edge.r && <button type="button" className="us-kpis__a is-r" aria-label="Next cards" onClick={() => go(1)}><ChevronRight size={18} strokeWidth={2.6} aria-hidden="true" /></button>}
    </div>
  )
}

export default function UtilityShiftingOverview() {
  const navigate = useNavigate()
  const location = useLocation()
  const projectId = resolveProjectId(location.pathname)
  const { saveRouteTitle } = usePageTitle()

  const [data, setData] = useState(() => cachedUtility(projectId))
  const [error, setError] = useState(null)
  const [sel, setSel] = useState(null)
  const [seg, setSeg] = useState(null)
  const ramp = useRamp(data)

  // project name in the top bar and in the banner
  const title = data?.projectName || sessionStorage.getItem('projectName') || ''
  useEffect(() => {
    saveRouteTitle(location.pathname, title ? `Utility Shifting Overview - ${title}` : 'Utility Shifting Overview')
  }, [title, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!projectId) return undefined
    let live = true
    const cached = cachedUtility(projectId)
    window.scrollTo(0, 0)
    setData(cached)
    setError(null)
    setSel(null)
    setSeg(null)
    fetchUtility(projectId)
      // keep the shown data when nothing changed, so the page does not animate twice
      .then((d) => live && setData((old) => (JSON.stringify(old) === JSON.stringify(d) ? old : d)))
      .catch((e) => live && setError(errorText(e)))
    return () => { live = false }
  }, [projectId])

  const calc = useMemo(() => {
    if (!data) return null
    const rows = data.types.flatMap((t) => t.categories.map((c, k) => ({
      type: t.type, cat: c.name, first: k === 0, span: t.categories.length,
      done: c.completed, prog: c.inProgress, ns: c.notStarted,
      total: c.completed + c.inProgress + c.notStarted,
    })))
    const done = rows.reduce((a, r) => a + r.done, 0)
    const prog = rows.reduce((a, r) => a + r.prog, 0)
    const total = rows.reduce((a, r) => a + r.total, 0)
    const biggest = Math.max(1, ...rows.map((r) => r.total))
    const step = biggest <= 40 ? 10 : biggest <= 120 ? 20 : biggest <= 250 ? 50 : 100
    const axis = Math.ceil(biggest / step) * step
    const ticks = Array.from({ length: axis / step + 1 }, (_, k) => k * step)
    return { rows, done, prog, total, axis, ticks, frac: total ? done / total : 0 }
  }, [data])

  let body
  if (!projectId) {
    body = <div className="us-page"><p className="us-error">No project selected. Open this page from the Works page.</p></div>
  } else if (error && !data) {
    body = <div className="us-page"><p className="us-error">Could not load utility shifting: {error}</p></div>
  } else if (!data || !calc) {
    body = <div className="us-page"><p className="us-note">Loading utility shifting...</p></div>
  } else {
    const { rows, axis, ticks } = calc

    const hit = (type, cat, s) => !sel || (sel.type === type && (!sel.cat || sel.cat === cat) && (!sel.status || sel.status === s))
    const same = (a, b) => !!a && a.type === b.type && (a.cat || '') === (b.cat || '') && (a.status || '') === (b.status || '')
    const showTip = (e, i, s) => {
      const b = e.currentTarget.getBoundingClientRect()
      setSeg({ i, s, x: Math.max(8, Math.min(b.left + b.width / 2 - 118, window.innerWidth - 252)), y: b.bottom + 220 > window.innerHeight ? b.top - 112 : b.bottom + 6 })
    }
    const choose = (next) => { setSel(next); setSeg(null) }

    const picked = sel ? rows.filter((r) => r.type === sel.type && (!sel.cat || r.cat === sel.cat)) : []
    const selSum = picked.reduce((a, r) => a + (sel.status ? r[sel.status] : r.total), 0)
    const selItems = sel ? (sel.status ? 1 : sel.cat ? 2 : picked.length * 2) : 0

    const pct = `${(calc.frac * ramp * 100).toFixed(1)}%`

    body = (
      <div className="us-page">
        <div className="us-head">
          <h1>{title ? `${title} - Utility Shifting Overview` : 'Utility Shifting Overview'}</h1>
          <button type="button" className="us-up" onClick={() => navigate(`/Works?project_id=${projectId}`)}>
            <ArrowLeftIcon size={14} strokeWidth={2.6} aria-hidden="true" />
            Back
          </button>
        </div>

        {error && <p className="us-error">Could not refresh, showing the last saved data: {error}</p>}

        <KpiRow ramp={ramp} items={[
          { label: 'Total utilities', value: calc.total, color: '#8a99b3', num: '#0f2d5e' },
          { label: 'In progress', value: calc.prog, color: '#1456c0', num: '#1456c0' },
          { label: 'Completed', value: calc.done, color: '#2fa850', num: '#1f8a45' },
          { label: 'Length completed (m)', value: data.summary.lengthCompleted, color: '#2fa850', num: '#0f2d5e' },
          { label: 'Length not completed (m)', value: data.summary.lengthNotCompleted, color: '#c8102e', num: '#0f2d5e' },
        ]} />

        <div className="us-row">
          <section className="us-card us-card--status">
            <div className="us-hd">
              <span className="us-hd__t">
                Utility Shifting Status
              </span>
            </div>
            <div className="us-status">
              <div className="us-ring">
                <svg viewBox="0 0 156 156" role="img" aria-label={`${pct} overall progress`}>
                  <defs>
                    <linearGradient id="us-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2fb35a" /><stop offset="1" stopColor="#1f8f45" /></linearGradient>
                  </defs>
                  <circle cx="78" cy="78" r={RING_R} fill="none" stroke="#e3eaf5" strokeWidth="15" />
                  <circle cx="78" cy="78" r={RING_R} fill="none" stroke="url(#us-grad)" strokeWidth="15" strokeLinecap="round"
                    strokeDasharray={`${(calc.frac * ramp * RING_C).toFixed(2)} ${RING_C.toFixed(2)}`} transform="rotate(-90 78 78)" />
                </svg>
                <div className="us-ring__t"><b>{pct}</b><span>Overall progress</span></div>
              </div>
              <p className="us-status__n"><Count value={calc.done} ramp={ramp} /> of <Count value={calc.total} ramp={ramp} /> utilities shifted</p>
            </div>
          </section>

          <section className="us-card us-card--types">
            <div className="us-hd">
              <span className="us-hd__t">
                Utility Type Status
              </span>
              <span className={`us-hd__h${sel ? ' is-on' : ''}`}>
                {sel && !sel.status
                  ? `${selItems} ${selItems === 1 ? 'item' : 'items'} selected · Sum of utilities: ${selSum} · ${sel.cat || sel.type}`
                  : sel ? `Sum of utilities: ${selSum} · ${STATUS_NAME[sel.status]} · ${sel.cat}`
                  : ''}
              </span>
            </div>
            <div className="us-chart">
              <div className="us-scroll"><div className="us-grid" role="table" aria-label="Utility type status">
                <div className="us-gh us-gh--c">Utility type</div>
                <div className="us-gh us-gh--r">Utility category</div>
                <div className="us-gh"></div>

                {rows.map((r, i) => {
                  const typeOn = !!sel && sel.type === r.type && !sel.cat && !sel.status
                  const catOn = !!sel && sel.type === r.type && sel.cat === r.cat && !sel.status
                  const typeHit = !sel || sel.type === r.type
                  const catHit = !sel || (sel.type === r.type && (!sel.cat || sel.cat === r.cat))
                  return (
                    <Fragment key={`${r.type}-${r.cat}`}>
                      {r.first && (
                        <button type="button" className={`us-ty${typeOn ? ' is-sel' : ''}${sel && !typeHit ? ' is-dim' : ''}`}
                          style={{ gridRow: `span ${r.span}` }} aria-pressed={typeOn} onClick={() => choose(typeOn ? null : { type: r.type })}>
                          {r.type}
                        </button>
                      )}
                      <button type="button" className={`us-ct${catOn ? ' is-sel' : ''}${sel && !catHit ? ' is-dim' : ''}`}
                        aria-pressed={catOn} onClick={() => choose(catOn ? null : { type: r.type, cat: r.cat })}>
                        {r.cat}
                      </button>
                      <div className="us-tr">
                        <div className="us-tr__in">
                          {['done', 'prog', 'ns'].map((s) => {
                            const on = !!sel && sel.status === s && sel.type === r.type && sel.cat === r.cat
                            return (
                              <button key={s} type="button" className="us-seg"
                                aria-label={`${r.cat}, ${STATUS_NAME[s].toLowerCase()}, ${r[s]}`}
                                style={{ width: `${(r[s] / axis) * 100}%`, background: COLOR[s], opacity: hit(r.type, r.cat, s) ? 1 : 0.22, ...(on ? { outline: '2px solid #0b1220', position: 'relative', zIndex: 1 } : {}) }}
                                onMouseEnter={(e) => showTip(e, i, s)} onMouseLeave={() => setSeg(null)}
                                onFocus={(e) => showTip(e, i, s)} onBlur={() => setSeg(null)}
                                onClick={() => choose(same(sel, { type: r.type, cat: r.cat, status: s }) ? null : { type: r.type, cat: r.cat, status: s })} />
                            )
                          })}
                          {seg && seg.i === i && (
                            <div className="us-segtip" style={{ left: seg.x, top: seg.y }}>
                              <div>Utility type : {r.type}</div>
                              <div>Category : {r.cat}</div>
                              <div>Shifting status : {STATUS_NAME[seg.s]}</div>
                              <div>Total utilities : {r[seg.s]}</div>
                            </div>
                          )}
                        </div>
                        <span className="us-cnt"><Count value={r.total} ramp={ramp} /></span>
                      </div>
                    </Fragment>
                  )
                })}
              </div></div>
              <div className="us-axis"><span />
                <div>{ticks.map((t) => <span key={t}>{t}</span>)}</div>
              </div>
              <div className="us-axisname">No of Utilities</div>
              <div className="us-keys">
                <span className="us-key"><i style={{ background: COLOR.done }} />Completed</span>
                <span className="us-key"><i style={{ background: COLOR.prog }} />In progress</span>
                <span className="us-key"><i style={{ background: COLOR.ns }} />Not started</span>
              </div>
            </div>
          </section>
        </div>

        <MapCard points={data.points} />
      </div>
    )
  }

  return <Dashboard>{body}</Dashboard>
}