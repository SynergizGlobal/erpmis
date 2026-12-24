import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import CountUp from 'react-countup'
import { LineChart, Line, XAxis, YAxis, ReferenceLine, Legend, ResponsiveContainer } from 'recharts'
import { mappls } from 'mappls-web-maps'
import {
  ArrowLeft as ArrowLeftIcon, ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon, Home as HomeIcon,
} from 'lucide-react'
import Dashboard from '../Dashboard/Dashboard'
import { usePageTitle } from '../../context/PageTitleContext'
import { API_BASE_URL } from '../../config'
import './execution.css'

const cacheKey = (projectId) => `execution-overview-cache:${projectId}`

function cachedOverview(projectId) {
  try { return JSON.parse(localStorage.getItem(cacheKey(projectId))) } catch { return null }
}

const errorText = (e) => e.response?.data?.error || e.message || 'Request failed'

// same rule as the live page: id from the URL (/execution-overview/P01), otherwise the one saved in the session
function resolveProjectId(pathname) {
  const last = pathname.split('/').filter(Boolean).pop()
  return last && last !== 'execution-overview' ? last : sessionStorage.getItem('projectId')
}

async function fetchOverview(projectId) {
  const params = { projectId }
  const get = (path) => axios.get(`${API_BASE_URL}/execution/${path}`, { params, withCredentials: true }).then((r) => r.data)
  const [info, kpi, scurve, alignment] = await Promise.allSettled(['project-info', 'kpi', 'scurve', 'alignment'].map(get))
  if (kpi.status === 'rejected') throw kpi.reason

  const old = cachedOverview(projectId)
  const failed = [scurve, alignment].find((r) => r.status === 'rejected')
  const data = {
    projectName: info.value?.projectName ?? '',
    kpiRows: kpi.value,
    scurve: scurve.status === 'fulfilled' ? scurve.value : old?.scurve ?? null,
    alignment: alignment.status === 'fulfilled' ? alignment.value : old?.alignment ?? null,
    warning: failed ? errorText(failed.reason) : null,
    mapError: alignment.status === 'rejected' ? errorText(alignment.reason) : null,
  }
  try { localStorage.setItem(cacheKey(projectId), JSON.stringify(data)) } catch { /* ignore */ }
  return data
}

const DURATION = 1.6

const Count = ({ value, ...rest }) => {
  const v = Number(value) || 0
  return <CountUp end={v} duration={DURATION} separator="," decimals={v % 1 ? 2 : 0} {...rest} />
}

function toCards(rows) {
  return (rows || []).map((r, i) => {
    const title = r.structure_type || ''
    if (r.Completed_Nos != null) {
      return { id: i, title, type: 'split', completed: r.Completed_Nos || 0, inProgress: r.In_Progress_Nos || 0, total: r.Total_Nos || 0 }
    }
    if (r.Scope != null) {
      const completed = r.Completed || 0
      const pct = r.Scope > 0 ? (completed / r.Scope) * 100 : 0
      return { id: i, title, type: /formation/i.test(title) ? 'bar' : 'stacked', completed, total: r.Scope, pct: pct.toFixed(2) }
    }
    return { id: i, title, type: 'donut', pct: r.Completed || 0 }
  })
}

function Donut({ pct }) {
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <svg className="eo-donut" viewBox="0 0 90 90" aria-label={`${pct}%`}>
      <circle cx="45" cy="45" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
      <circle className="eo-donut__arc" style={{ '--c': c }} cx="45" cy="45" r={r} fill="none"
        stroke="#16a34a" strokeWidth="10" strokeLinecap="round" strokeDasharray={c}
        strokeDashoffset={c - (Math.min(pct, 100) / 100) * c} transform="rotate(-90 45 45)" />
      <CountUp end={Number(pct) || 0} duration={DURATION} decimals={pct % 1 ? 2 : 0} suffix="%">
        {({ countUpRef }) => <text ref={countUpRef} x="45" y="45" textAnchor="middle" dominantBaseline="central" />}
      </CountUp>
    </svg>
  )
}

function KpiCard({ card }) {
  const scope = <div className="eo-sub"><Count value={card.total} /></div>

  return (
    <div className="eo-kpi">
      <div className="eo-kpi__body">
        {card.type === 'donut' && (
          <>
           
            <Donut pct={card.pct} />
             <span className="eo-top eo-g">Completed</span>
          </>
        )}
        {card.type === 'bar' && (
          <>
            {scope}
            <div className="eo-bottom">
             
              <div className="eo-main eo-g"><Count value={card.completed} /></div>
              <div className="eo-bar"><div className="eo-bar__fill" style={{ width: `${Math.min(card.pct, 100)}%` }} /></div>
              <span className="eo-pct"><Count value={card.pct} decimals={2} suffix="%" /></span>
               <span className="eo-top eo-g">Completed</span>
            </div>
          </>
        )}
        {card.type === 'stacked' && (
          <>
            {scope}
            <div className="eo-bottom">
              <span className="eo-top eo-g">Completed</span>
              <div className="eo-main eo-g"><Count value={card.completed} /></div>
            </div>
          </>
        )}
        {card.type === 'split' && (
          <>
            {scope}
            <div className="eo-bottom">
              
              <div className="eo-split eo-split--vals">
                <span className="eo-g"><Count value={card.completed} /></span>
                <span className="eo-o"><Count value={card.inProgress} /></span>
              </div>
              <div className="eo-split">
                <span className="eo-top eo-g">Completed</span>
                <span className="eo-top eo-o">In Progress</span>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="eo-kpi__foot">{card.title.replace(/ \(.*\)/, '')}</div>
    </div>
  )
}
const MIN_CARD = 205
const GAP = 10

function KpiSlider({ cards }) {
  const wrap = useRef(null)
  const track = useRef(null)
  const [visible, setVisible] = useState(Math.max(1, Math.min(4, cards.length)))
  const [edge, setEdge] = useState({ start: true, end: true })

  const measure = () => {
    const w = wrap.current?.clientWidth || 0
    const fit = Math.floor((w + GAP) / (MIN_CARD + GAP))
    setVisible(Math.max(1, Math.min(cards.length, fit)))
  }
  const update = () => {
    const el = track.current
    if (!el) return
    setEdge({
      start: el.scrollLeft < 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    })
  }

  useEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [cards.length])

  useEffect(() => {
    track.current?.scrollTo({ left: 0 })
    requestAnimationFrame(update)
  }, [visible])

  const move = (dir) => {
    const el = track.current
    el.scrollBy({ left: dir * (el.firstElementChild.offsetWidth + GAP), behavior: 'smooth' })
  }

  const overflow = cards.length > visible

  return (
    <section className="eo-slider" ref={wrap} aria-label="Key progress figures">
      {overflow && !edge.start && (
        <button type="button" className="eo-arrow eo-arrow--l" onClick={() => move(-1)} aria-label="Previous">
          <ChevronLeftIcon size={16} strokeWidth={2.4} />
        </button>
      )}
      <div className="eo-track" ref={track} onScroll={update} style={{ '--eo-cols': visible }}>
        {cards.map((c) => <KpiCard key={c.id} card={c} />)}
      </div>
      {overflow && !edge.end && (
        <button type="button" className="eo-arrow eo-arrow--r" onClick={() => move(1)} aria-label="Next">
          <ChevronRightIcon size={16} strokeWidth={2.4} />
        </button>
      )}
    </section>
  )
}

const MAPPLS_TOKEN = process.env.REACT_APP_MAPPLS_TOKEN
const MAP_ID = 'eo-mappls-map'
const MAP_TIMEOUT_MS = 20000
let mapSeq = 0 // every map gets its own element, so an old map can never clash with a new one

const FORMATION = { Earthwork: 'circle', Blanketing: 'square' }
const BRIDGES = { 'Major Bridge': 'plus', 'Minor Bridge': 'cross', ROB: 'diamond', RUB: 'triangle' }

const LEGEND = [
  ['#00b050', 'Completed'], ['#b5e6a2', 'WIP:>90%'], ['#ffff00', 'WIP:60-90%'],
  ['#f4b183', 'WIP:30-60%'], ['#ed7d31', 'WIP:<30%'], ['#bfbfbf', 'Not Started'],
]

function statusOf(progress) {
  const p = Number(progress) || 0
  if (p > 97) return 0
  if (p > 90) return 1
  if (p >= 60) return 2
  if (p >= 30) return 3
  if (p > 0) return 4
  return 5
}
const colorOf = (progress) => LEGEND[statusOf(progress)][0]

const SHAPES = {
  circle: '<circle cx="10" cy="10" r="6" />',
  square: '<rect x="4" y="4" width="12" height="12" />',
  plus: '<path d="M7 2h6v5h5v6h-5v5H7v-5H2V7h5z" />',
  cross: '<path d="M7 2h6v5h5v6h-5v5H7v-5H2V7h5z" transform="rotate(45 10 10)" />',
  diamond: '<path d="M10 1 19 10 10 19 1 10z" />',
  triangle: '<path d="M10 2 19 18H1z" />',
}
const sizeOf = (kind) => (kind === 'circle' ? 14 : 20)
const shapeSvg = (kind, fill, size = sizeOf(kind)) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="${fill}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" style="display:block;filter:drop-shadow(0 0 1px rgba(0,0,0,.7))">${SHAPES[kind]}</svg>`

const fmt = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })
const unitName = (u) => (/^cum$/i.test(u || '') ? 'CuM' : u || '')
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function popupOf(p) {
  const s = statusOf(p.progress)
  const status = s === 0 ? 'Completed' : s === 5 ? 'Not Started' : 'In Progress'
  const rows = [
    ['Structure Type', p.structure_type],
    ['Structure', p.structure],
    ['Chainage', `Ch ${fmt(p.chainage)}`],
    ...(FORMATION[p.structure_type]
      ? [['Progress', `${fmt(p.completed)} ${unitName(p.unit)}`], ['Scope', `${fmt(p.scope)} ${unitName(p.unit)}`]]
      : [['Progress %', `${p.progress.toFixed(2)}%`]]),
    ['Status', status],
  ]
  return '<table style="font:12px/1.5 Arial,sans-serif;color:#111;border-collapse:collapse">' +
    rows.map(([k, v]) => `<tr><td style="padding:0 10px 0 0;white-space:nowrap">${esc(k)}:</td><td style="font-weight:700;white-space:nowrap">${esc(v)}</td></tr>`).join('') +
    '</table>'
}

// hides the Mappls SDK's own "is not defined" error so the dev overlay does not cover the page; the map keeps working
if (!window.__eoMapplsErrorGuard) {
  window.__eoMapplsErrorGuard = true
  const fromMappls = (message, stack) => /is not defined/.test(message || '') && String(stack || '').includes('apis.mappls.com')
  window.addEventListener('error', (e) => {
    if (fromMappls(e.message, `${e.filename || ''} ${e.error?.stack || ''}`)) {
      e.stopImmediatePropagation()
      e.preventDefault()
    }
  }, true)
  window.addEventListener('unhandledrejection', (e) => {
    if (fromMappls(e.reason?.message, e.reason?.stack)) {
      e.stopImmediatePropagation()
      e.preventDefault()
    }
  }, true)
}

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

function viewOf(pts, w = 800, h = 320) {
  if (pts.length === 0) return { center: [13.65, 76.95], zoom: 9 }
  const lats = pts.map((p) => p.lat), lngs = pts.map((p) => p.lng)
  const s = Math.min(...lats), n = Math.max(...lats), west = Math.min(...lngs), e = Math.max(...lngs)
  const zoomLng = Math.log2((Math.max(w, 100) * 360) / (512 * Math.max(e - west, 0.001)))
  const zoomLat = Math.log2((Math.max(h, 100) * 340) / (512 * Math.max(n - s, 0.001)))
  return {
    center: [(s + n) / 2, (west + e) / 2],
    zoom: Math.max(3, Math.min(16, Math.min(zoomLng, zoomLat) - 0.35)),
  }
}

// The lines are a layer of THIS map only (not sdk.Polyline), so they are destroyed with the map and cannot appear on another page.
// They are drawn in the order given: later lines lie on top.
const LINES_ID = 'eo-lines'
function drawLines(map, lines) {
  const data = {
    type: 'FeatureCollection',
    features: lines.map((l) => ({
      type: 'Feature',
      properties: { color: l.color, width: l.width, opacity: l.opacity ?? 1 },
      geometry: { type: 'LineString', coordinates: l.path.map((p) => [p.lng, p.lat]) },
    })),
  }
  try {
    const source = map.getSource(LINES_ID)
    if (source) { source.setData(data); return }
    map.addSource(LINES_ID, { type: 'geojson', data })
    map.addLayer({
      id: LINES_ID, type: 'line', source: LINES_ID,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-opacity': ['get', 'opacity'] },
    })
  } catch (err) { console.error('Alignment lines could not be drawn:', err) }
}

// takes the markers off the map before it is closed
function clearShapes(map, list) {
  list.forEach((o) => {
    try { sdk.removeLayer({ map, layer: o }) } catch { /* already removed */ }
    try { o.remove?.() } catch { /* already removed */ }
  })
}

function LocationPanel({ alignment, error }) {
  const [layer, setLayer] = useState('formation')
  const [status, setStatus] = useState(MAPPLS_TOKEN ? 'loading' : 'no-token')
  const [hover, setHover] = useState(null)
  const [selected, setSelected] = useState(null)
  const [tilt, setTilt] = useState(false)
  const mapRef = useRef(null)
  const mapBox = useRef(null)
  const canvas = useRef(null)
  const host = useRef(null)
  const [attempt, setAttempt] = useState(0)
  const shapes = useRef([])

  const { pts, line } = useMemo(() => {
    const pts = (alignment?.points ?? [])
      .filter((p) => p.lat != null && p.lat !== '' && p.lng != null && p.lng !== '')
      .map((p) => ({ ...p, lat: Number(p.lat), lng: Number(p.lng), chainage: Number(p.chainage), progress: Number(p.progress) || 0 }))
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
    const byChainage = (a, b) => a.chainage - b.chainage
    const earth = pts.filter((p) => p.structure_type === 'Earthwork').sort(byChainage)
    return { pts, line: earth.length > 1 ? earth : [...pts].sort(byChainage) }
  }, [alignment])

  const ptsRef = useRef(pts)
  ptsRef.current = pts

  const goHome = () => {
    const map = mapRef.current
    const el = host.current
    if (!map || !el) return
    const { center, zoom } = viewOf(ptsRef.current, el.clientWidth, el.clientHeight)
    try {
      map.resize()
      map.setCenter({ lat: center[0], lng: center[1] })
      map.setZoom(zoom)
    } catch { /* ignore */ }
  }

  const zoomBy = (d) => {
    const map = mapRef.current
    if (!map) return
    try { map.setZoom(map.getZoom() + d) } catch { /* ignore */ }
  }
  const toggleTilt = () => {
    const map = mapRef.current
    if (!map) return
    const next = !tilt
    try {
      if (map.easeTo) map.easeTo({ pitch: next ? 60 : 0, duration: 400 })
      else map.setPitch(next ? 60 : 0)
      setTilt(next)
    } catch { /* ignore */ }
  }

  useEffect(() => {
    if (!MAPPLS_TOKEN) return undefined
    let alive = true
    let loaded = false
    let ro = null
    let settle = null
    let retry = null
    let hostEl = null
    const restartSdk = () => { if (!window.__eoMapplsLoaded) window.__eoMapplsReady = null }
    const timer = setTimeout(() => {
      if (!alive || loaded) return
      // the first time out: try once more by itself, after that show the message with a Retry button
      if (attempt < 1) { restartSdk(); setAttempt((a) => a + 1) } else setStatus('failed')
    }, MAP_TIMEOUT_MS)

    const create = (m, tries) => {
      if (!alive) return
      if (!canvas.current) {
        if (tries < 15) retry = setTimeout(() => create(m, tries + 1), 200)
        return
      }
      hostEl = document.createElement('div')
      hostEl.id = `${MAP_ID}-${++mapSeq}`
      hostEl.style.cssText = 'width:100%;height:100%'
      canvas.current.appendChild(hostEl)
      host.current = hostEl
      const { center, zoom } = viewOf(ptsRef.current)
      let map
      try {
        map = m.Map({ id: hostEl.id, properties: { center, zoom, zoomControl: false, location: false, clickableIcons: false } })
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
    }

    setStatus('loading')
    loadSdk().then((m) => create(m, 0))

    return () => {
      alive = false
      clearTimeout(timer)
      clearTimeout(settle)
      clearTimeout(retry)
      ro?.disconnect()
      const map = mapRef.current
      clearShapes(map, shapes.current)
      shapes.current = []
      mapRef.current = null
      if (host.current === hostEl) host.current = null
      // a map that is still loading is removed after its load event (removing it earlier breaks the SDK's pending requests);
      // until then its element is only hidden
      if (map && loaded) {
        try { map.remove() } catch { /* ignore */ }
        hostEl?.remove()
      } else if (hostEl) {
        hostEl.style.display = 'none'
      }
    }
  }, [attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (status === 'ready') goHome() }, [status, pts])

  useEffect(() => { setSelected(null); setHover(null) }, [layer, pts])

  useEffect(() => {
    const map = mapRef.current
    if (status !== 'ready' || !map) return
    clearShapes(map, shapes.current)
    shapes.current = []

    const kinds = layer === 'formation' ? FORMATION : BRIDGES
    const path = line.map((p) => ({ lat: p.lat, lng: p.lng }))

    const lines = []
    if (path.length > 1 && layer === 'formation') {
      lines.push({ path, color: '#9ca3af', width: 11 })
      lines.push({ path, color: '#ffffff', width: 7 })
      line.slice(0, -1).forEach((p, i) => {
        if (statusOf(p.progress) === 5) return
        lines.push({ path: [path[i], path[i + 1]], color: colorOf(p.progress), width: 5 })
      })
    } else if (path.length > 1) {
      lines.push({ path, color: '#ffffff', width: 2, opacity: 0.7 })
    }
    drawLines(map, lines)

    pts.forEach((p, i) => {
      const kind = kinds[p.structure_type]
      if (!kind) return
      if (layer === 'formation') {
        shapes.current.push(sdk.Marker({
          map,
          position: { lat: p.lat, lng: p.lng },
          html: `<div class="eo-mk eo-mk--line" data-i="${i}" style="--c:${colorOf(p.progress)}"></div>`,
          width: 22, height: 22,
        }))
        return
      }
      const size = sizeOf(kind)
      shapes.current.push(sdk.Marker({
        map,
        position: { lat: p.lat, lng: p.lng },
        html: `<div class="eo-mk" data-i="${i}" style="width:${size}px;height:${size}px">${shapeSvg(kind, colorOf(p.progress))}</div>`,
        width: size, height: size,
      }))
    })
  }, [status, layer, pts, line])

  useEffect(() => {
    if (status !== 'ready') return undefined
    const el = host.current
    const box = mapBox.current
    if (!el || !box) return undefined
    const idxOf = (t) => { const m = t.closest?.('.eo-mk'); return m ? Number(m.dataset.i) : null }
    let down = null
    const onMove = (e) => {
      const i = idxOf(e.target)
      if (i == null) { setHover((h) => (h ? null : h)); return }
      const r = box.getBoundingClientRect()
      setHover({ i, x: e.clientX - r.left, y: e.clientY - r.top, w: r.width })
    }
    const onLeave = () => setHover(null)
    const onDown = (e) => { down = { x: e.clientX, y: e.clientY } }
    const onClick = (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return
      const i = idxOf(e.target)
      if (i != null) setSelected((s) => (s === i ? null : i))
      else if (e.target.tagName === 'CANVAS') setSelected(null)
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
      host.current?.querySelectorAll('.eo-mk').forEach((m) => {
        const sel = Number(m.dataset.i) === selected
        m.classList.toggle('is-sel', sel)
        if (m.parentElement) m.parentElement.style.zIndex = sel ? '10' : ''
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [selected, status, layer, pts, line])

  const kinds = layer === 'formation' ? FORMATION : BRIDGES
  const none = status === 'ready' && !pts.some((p) => kinds[p.structure_type])

  return (
    <section className="eo-panel">
      <h2>Locationwise Progress</h2>
      <div ref={mapBox} className={`eo-map${selected != null ? ' has-sel' : ''}`}>
        <div ref={canvas} className="eo-map__canvas" />

        {hover && pts[hover.i] && (
          <div className={`eo-tip${hover.x > hover.w / 2 ? ' eo-tip--left' : ''}`} style={{ left: hover.x, top: hover.y }}
            dangerouslySetInnerHTML={{ __html: popupOf(pts[hover.i]) }} />
        )}
        {selected != null && pts[selected] && (
          <div className="eo-pin">
            <button type="button" className="eo-pin__x" onClick={() => setSelected(null)} aria-label="Clear selection">×</button>
            <div dangerouslySetInnerHTML={{ __html: popupOf(pts[selected]) }} />
          </div>
        )}

        {status === 'no-token' && (
          <p className="eo-map__msg"><span>Map key missing. Add <code>REACT_APP_MAPPLS_TOKEN=your_key</code> to the frontend <code>.env.development</code> file and restart the frontend.</span></p>
        )}
        {status === 'loading' && <p className="eo-map__msg"><span>Loading map…</span></p>}
        {status === 'failed' && (
          <p className="eo-map__msg"><span>The map could not load. Check the Mappls key and that this address (for example localhost:3000) is allowed for it.{' '}
            <button type="button" className="eo-up" onClick={() => { if (!window.__eoMapplsLoaded) window.__eoMapplsReady = null; setStatus('loading'); setAttempt((a) => a + 1) }}>Retry</button></span></p>
        )}

        <div className="eo-ctrl">
          <button type="button" onClick={goHome} aria-label="Zoom to the whole alignment" title="Zoom to the whole alignment">
            <HomeIcon size={16} />
          </button>
          <button type="button" onClick={() => zoomBy(1)} aria-label="Zoom in" title="Zoom in">+</button>
          <button type="button" onClick={() => zoomBy(-1)} aria-label="Zoom out" title="Zoom out">−</button>
          <button type="button" className={`eo-ctrl__3d${tilt ? ' is-on' : ''}`} onClick={toggleTilt}
            aria-pressed={tilt} aria-label="Toggle 3D view" title="Toggle 3D view">3D</button>
        </div>

        <div className="eo-modes" role="radiogroup" aria-label="Map layer">
          {['formation', 'bridges'].map((k) => (
            <label key={k}>
              <input type="radio" name="layer" checked={layer === k} onChange={() => setLayer(k)} />
              {k === 'formation' ? 'Formation' : 'Bridges'}
            </label>
          ))}
        </div>

        {none && (
          <div className="eo-map__note">
            {error ? `Map data failed: ${error}` : 'The map query returned no points for this project'}
          </div>
        )}

        {layer !== 'formation' && (
          <div className="eo-symbols">
            {Object.entries(kinds).map(([type, kind]) => (
              <span key={type}><i dangerouslySetInnerHTML={{ __html: shapeSvg(kind, '#fff', 14) }} />{type}</span>
            ))}
          </div>
        )}
        <div className="eo-legend">
          {LEGEND.map(([c, t]) => <span key={t}><i style={{ background: c }} />{t}</span>)}
        </div>
      </div>
    </section>
  )
}

const SERIES = {
  baseline: { name: 'Baseline', color: '#4e79a7', faded: '#d3dce6' },
  actual: { name: 'actual', color: '#59a14f', faded: '#d3e6d0' },
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const TIP_W = 172
const TIP_H = 74

function monthOf(x, given, labels) {
  if (given) return given
  const [m, yy] = String(labels?.[0] ?? '').split(' ')
  const start = MON.indexOf(m)
  if (start < 0) return ''
  const n = start + Math.round(x * 4)
  return `${MON[n % 12]} ${String((Number(yy) + Math.floor(n / 12)) % 100).padStart(2, '0')}`
}

function HitDot({ cx, cy, index, series, box, onHover, onPick }) {
  if (cx == null || cy == null) return <g key={index} />
  const point = (e) => {
    const svg = e.currentTarget.ownerSVGElement.getBoundingClientRect()
    const b = box.current.getBoundingClientRect()
    return { s: series, i: index, x: svg.left - b.left + cx, y: svg.top - b.top + cy }
  }
  return (
    <circle key={index} cx={cx} cy={cy} r={8} fill="transparent" style={{ cursor: 'pointer' }}
      onMouseEnter={(e) => onHover(point(e))} onMouseLeave={() => onHover(null)}
      onClick={(e) => { e.stopPropagation(); onPick(point(e)) }} />
  )
}

function PointInfo({ pt, row, w, h, selected }) {
  const left = pt.x + 14 + TIP_W > w
  const up = pt.y + 14 + TIP_H > h
  const { color } = SERIES[pt.s]
  const size = selected ? 12 : 8
  return (
    <>
      <i className={`eo-cdot${selected ? ' is-sel' : ''}`} style={{ left: pt.x, top: pt.y, width: size, height: size, background: color }} />
      <table className="eo-ctip" style={{ left: left ? pt.x - 14 - TIP_W : pt.x + 14, top: up ? pt.y - 14 - TIP_H : pt.y + 14 }}>
        <tbody>
          <tr><td>Category:</td><th>{SERIES[pt.s].name}</th></tr>
          <tr><td>Month:</td><th>{row[`${pt.s}M`]}</th></tr>
          <tr><td>Progress:</td><th>{Math.round(row[pt.s])}%</th></tr>
        </tbody>
      </table>
    </>
  )
}

function ConstructionPanel({ scurve }) {
  const [hover, setHover] = useState(null)
  const [sel, setSel] = useState(null)
  const box = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const labels = scurve?.labels ?? []

  const rows = useMemo(() => {
    const byX = new Map()
    ;['baseline', 'actual'].forEach((s) => {
      (scurve?.[s] ?? []).forEach(([x, y, m]) => {
        const r = byX.get(x) ?? { x }
        r[s] = y
        r[`${s}M`] = monthOf(x, m, scurve?.labels)
        byX.set(x, r)
      })
    })
    return [...byX.values()].sort((a, b) => a.x - b.x)
  }, [scurve])

  useEffect(() => { setSel(null); setHover(null) }, [scurve])

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      setSize({ w: e.contentRect.width, h: e.contentRect.height })
      setSel(null); setHover(null)
    })
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const pick = (pt) => setSel((s) => (s && s.s === pt.s && s.i === pt.i ? null : pt))
  const line = (s, width) => (
    <Line key={s} name={SERIES[s].name} dataKey={s} type="linear" connectNulls={false}
      stroke={sel && sel.s !== s ? SERIES[s].faded : SERIES[s].color} strokeWidth={width} animationDuration={DURATION * 1000}
      activeDot={false}
      dot={(p) => <HitDot key={p.index} cx={p.cx} cy={p.cy} index={p.index} series={s} box={box} onHover={setHover} onPick={pick} />} />
  )
  const same = hover && sel && hover.s === sel.s && hover.i === sel.i

  return (
    <section className="eo-panel">
      <h2>Construction Progress</h2>
      <div className="eo-chart" ref={box}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 12, right: 14, bottom: 4, left: 0 }} onClick={() => setSel(null)}>
            <XAxis type="number" dataKey="x" domain={[0, Math.max(labels.length, 2) + 0.3]}
              ticks={labels.map((_, k) => k)} tickFormatter={(k) => labels[k] ?? ''} />
            <YAxis domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tickFormatter={(v) => `${v}%`} />
            <ReferenceLine y={0} stroke="#9ca3af" strokeDasharray="2 3" />
            <Legend verticalAlign="bottom" align="right" />
            {line('baseline', 2.6)}
            {line('actual', 2.8)}
          </LineChart>
        </ResponsiveContainer>
        {hover && !same && rows[hover.i] && <PointInfo pt={hover} row={rows[hover.i]} w={size.w} h={size.h} />}
        {sel && rows[sel.i] && <PointInfo pt={sel} row={rows[sel.i]} w={size.w} h={size.h} selected />}
      </div>
    </section>
  )
}


export default function ExecutionOverview() {
  const navigate = useNavigate()
  const location = useLocation()
  const { saveRouteTitle } = usePageTitle()
  const projectId = resolveProjectId(location.pathname)
  const [data, setData] = useState(() => cachedOverview(projectId))
  const [error, setError] = useState(null)

  // page title in the top bar, same text as the live page
  const projectName = data?.projectName || sessionStorage.getItem('projectName')
  useEffect(() => {
    if (projectId) sessionStorage.setItem('projectId', projectId)
    saveRouteTitle(location.pathname, projectName ? `Execution Overview - ${projectName}` : 'Execution Overview')
  }, [projectId, projectName, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!projectId) return undefined
    let live = true
    window.scrollTo(0, 0)
    setData(cachedOverview(projectId))
    setError(null)
    fetchOverview(projectId)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(errorText(e)))
    return () => { live = false }
  }, [projectId])

  let body
  if (!projectId) {
    body = <div className="eo-page"><p className="eo-error">No project selected. Open a project from Works first.</p></div>
  } else if (error && !data) {
    body = <div className="eo-page"><p className="eo-error">Could not load execution overview: {error}</p></div>
  } else if (!data) {
    body = <div className="eo-page"><p className="eo-note">Loading…</p></div>
  } else {
    const cards = toCards(data.kpiRows)
    body = (
      <div className="eo-page">
        <header className="eo-header">
          <span />
          <h1>{data.projectName ? `${data.projectName} - Execution Overview` : 'Execution Overview'}</h1>
          <button type="button" className="eo-back" onClick={() => navigate(`/Works?project_id=${projectId}`)}>
            <ArrowLeftIcon size={14} strokeWidth={2.4} />
            Back
          </button>
        </header>

        {error && <p className="eo-error eo-error--inline">Could not refresh, showing the last saved data: {error}</p>}
        {!error && data.warning && <p className="eo-error eo-error--inline">Part of the page could not load: {data.warning}</p>}

        {cards.length === 0
          ? <p className="eo-note">No KPI data available for this project.</p>
          : <KpiSlider cards={cards} />}

        <div className="eo-row">
          <LocationPanel alignment={data.alignment} error={data.mapError} />
          <ConstructionPanel scurve={data.scurve} />
        </div>
      </div>
    )
  }

  return <Dashboard>{body}</Dashboard>
}