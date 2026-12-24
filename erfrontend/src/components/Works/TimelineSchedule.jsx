import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft as ArrowLeftIcon } from 'lucide-react'
import Dashboard from '../Dashboard/Dashboard'

import { usePageTitle } from '../../context/PageTitleContext'
import { API_BASE_URL } from '../../config'
import './timeline.css'

/* ==================== DATA LOADING ==================== */

async function loadLevel(projectId, ids) {
  const { data } = await axios.get(`${API_BASE_URL}/timeline-schedule/level`, { params: { projectId, path: ids.join(',') }, withCredentials: true })
  if (!data || typeof data !== 'object') throw new Error('The server did not return the timeline data')
  // an empty list may be left out of the answer, so a missing list counts as empty
  const ancestors = data.ancestors ?? []
  // every id in the address must have been found, otherwise the address is wrong (or an old link)
  // (an old link or bookmark stops working when the data behind it changes)
  if (ancestors.length !== ids.length || ancestors.some((a) => a.name == null)) {
    throw new Error('This address is not valid any more')
  }
  return { ...data, ancestors, rows: data.rows ?? [] }
}

/* ==================== HELPERS ==================== */

const LEVELS = [
  { header: 'Contract', plural: 'Contracts', drillTo: 'Structure Types' },
  { header: 'Structure Type', plural: 'Structure Types', drillTo: 'Structures' },
  { header: 'Structure', plural: 'Structures', drillTo: 'Components' },
  { header: 'Component', plural: 'Components', drillTo: 'Elements' },
  { header: 'Element', plural: 'Elements', drillTo: 'Activities' },
  { header: 'Activity', plural: 'Activities', drillTo: '' },
]
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAY = 86400000
const ms = (s) => Date.parse(`${s}T00:00:00Z`)
const iso = (t) => new Date(t).toISOString().slice(0, 10)
// today in the user's own time zone (toISOString gives the UTC date, which is the day before between 00:00 and 05:30 in India)
const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const dmy = (s) => `${s.slice(8, 10)}-${s.slice(5, 7)}-${s.slice(0, 4)}`
const pctText = (p) => `${Number.isInteger(p) ? p : Number(p).toFixed(2)}%`
const pctText2 = (p) => `${Number(p).toFixed(2)}%` // popup: always 2 decimals, like the live page
const errorText = (e) => e.response?.data?.error || e.message || 'Request failed'

// same rule as the live page: id from the URL (/timeline-schedule/P01), otherwise the one saved in the session
function resolveProjectId(pathname) {
  const last = pathname.split('/').filter(Boolean).pop()
  return last && last !== 'timeline-schedule' ? last : sessionStorage.getItem('projectId')
}

// time axis for the rows on screen: the range plus a little air, and ticks (months for a long range, days for a short one).
// The ticks are also the edges of the shaded bands.
function axisOf(rows) {
  const dated = rows.filter((r) => r.start && r.end)
  if (dated.length === 0) return null
  let lo = Math.min(...dated.map((r) => ms(r.start)))
  let hi = Math.max(...dated.map((r) => ms(r.end)))
  const pad = Math.max((hi - lo) * 0.04, DAY)
  lo -= pad
  hi += pad
  const span = hi - lo
  const pos = (t) => ((t - lo) / span) * 100
  const days = span / DAY
  const edges = []
  if (days > 120) {
    const step = Math.max(1, Math.ceil(Math.round(days / 30.4) / 9))
    const d0 = new Date(lo)
    for (let t = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + 1, 1); t < hi;) {
      const d = new Date(t)
      edges.push({ t, label: `${MON[d.getUTCMonth()]}-${String(d.getUTCFullYear()).slice(2)}` })
      t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + step, 1)
    }
  } else {
    const step = Math.max(1, Math.round(days / 8))
    for (let t = Math.ceil(lo / DAY) * DAY; t < hi; t += step * DAY) {
      const d = new Date(t)
      edges.push({ t, label: `${String(d.getUTCDate()).padStart(2, '0')}-${MON[d.getUTCMonth()]}` })
    }
  }
  const ticks = edges.map((e, i) => {
    const left = pos(e.t)
    const right = i + 1 < edges.length ? pos(edges[i + 1].t) : 100
    return { label: e.label, left, width: right - left, shaded: i % 2 === 0 }
  })
  return { pos, ticks, lo, hi }
}

/* ==================== PARTS ==================== */

// the path as chips: the levels opened so far (click one to go back) and the current level.
// Nothing is shown on the first level, and levels that have not been opened yet never appear.
function LevelSteps({ level, ancestors, onGo }) {
  if (level === 0) return null
  return (
    <nav className="tl-steps" aria-label="Levels">
      {LEVELS.slice(0, level + 1).map((lv, i) => {
        const done = i < level
        const cur = i === level
        return (
          <button key={lv.header} type="button" disabled={!done}
            className={`tl-step${done ? ' is-done' : ''}${cur ? ' is-cur' : ''}`}
            aria-current={cur ? 'step' : undefined} onClick={() => onGo(i)}>
            <span>{lv.header}</span>
            {done && <span className="tl-step__v">· {ancestors[i].name}</span>}
          </button>
        )
      })}
    </nav>
  )
}

function Stats({ rows, plural }) {
  const dated = rows.filter((r) => r.start && r.end)
  const avg = dated.length ? dated.reduce((a, r) => a + (r.pct || 0), 0) / dated.length : 0
  const first = dated.length ? dmy(iso(Math.min(...dated.map((r) => ms(r.start))))) : '-'
  const last = dated.length ? dmy(iso(Math.max(...dated.map((r) => ms(r.end))))) : '-'
  const items = [[plural, String(rows.length)], ['Progress', pctText(Math.round(avg * 100) / 100)], ['Earliest start', first], ['Latest finish', last]]
  return (
    <div className="tl-stats">
      {items.map(([k, v]) => (
        <div key={k} className="tl-stat"><span>{k}</span><b>{v}</b></div>
      ))}
    </div>
  )
}

/* ==================== PAGE ==================== */

// the header and menu stay mounted while the levels change, only the schedule below it reloads
export default function TimelineSchedule() {
  return <Dashboard><TimelineContent /></Dashboard>
}

function TimelineContent() {
  const navigate = useNavigate()
  const location = useLocation()
  const projectId = resolveProjectId(location.pathname)
  // row ids opened so far, outermost first (empty = contracts), kept in the history entry
  const ids = useMemo(() => (Array.isArray(location.state?.ids) ? location.state.ids : []), [location.state])
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [hover, setHover] = useState(null) // { id, style }: row under the mouse / keyboard focus and where its details box goes
  const [sel, setSel] = useState(null) // selected row on the last level
  const { saveRouteTitle } = usePageTitle()

  // page title in the top bar, same text as the live page
  const projectName = data?.projectName || sessionStorage.getItem('projectName')
  useEffect(() => {
    if (projectId) sessionStorage.setItem('projectId', projectId)
    saveRouteTitle(location.pathname, projectName ? `Timeline Schedule - ${projectName}` : 'Timeline Schedule')
  }, [projectId, projectName, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  // the level shown is the one that has been loaded (the address changes a moment before the data arrives)
  const open = data ? data.ancestors.map((a) => a.id) : ids
  const level = open.length
  // open another level: same address, a new history entry that remembers the levels
  const go = (list) => navigate(location.pathname, { state: { ids: list } })

  // (re)load whenever the project or the open level changes
  useEffect(() => {
    if (!projectId) return undefined
    let live = true
    setError(null)
    setHover(null)
    setSel(null)
    window.scrollTo(0, 0)
    loadLevel(projectId, ids)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(errorText(e)))
    return () => { live = false }
  }, [projectId, ids])

  useEffect(() => {
    const hide = () => setHover(null)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => { window.removeEventListener('scroll', hide, true); window.removeEventListener('resize', hide) }
  }, [])

  const rows = data?.rows ?? []
  const axis = useMemo(() => axisOf(rows), [rows])
  const today = ms(localToday())

  if (!projectId) {
    return <div className="tl-page"><p className="tl-error">No project selected. Open a project from Works first.</p></div>
  }
  if (error && !data) {
    return (
      <div className="tl-page">
        <p className="tl-error">Could not load the timeline schedule: {error}</p>
        {ids.length > 0 && (
          <button type="button" className="tl-up" onClick={() => go([])}>Start again from Contracts</button>
        )}
      </div>
    )
  }
  if (!data) return <div className="tl-page"><p className="tl-note">Loading…</p></div>

  const L = LEVELS[Math.min(level, LEVELS.length - 1)]
  const drillable = level < LEVELS.length - 1

  // The details box is placed with fixed coordinates, so the scroll area of the chart can never cut it off:
  // below the row when there is room, above it otherwise; on the side of the bar that has more space.
  const showTip = (r, el, mid) => {
    const b = el.getBoundingClientRect()
    const x = b.left + (b.width * mid) / 100
    const below = window.innerHeight - b.bottom > 210
    const right = x > window.innerWidth * 0.55
    setHover({
      id: r.id,
      style: {
        [below ? 'top' : 'bottom']: below ? b.bottom - 4 : window.innerHeight - b.top - 4,
        [right ? 'right' : 'left']: right ? Math.max(8, window.innerWidth - x) : Math.max(8, x),
      },
    })
  }

  const pick = (r) => {
    if (drillable && r.start) go([...open, r.id])
    else if (!drillable) setSel((s) => (s === r.id ? null : r.id))
  }

  return (
    <div className="tl-page">
      <header className="tl-head">
        <span />
        <h1>{data.projectName ? `${data.projectName} - Timeline Schedule` : 'Timeline Schedule'}</h1>
        {/* always visible: one level up when drilled in, otherwise back to Works (same as the live page) */}
        <button type="button" className="tl-up" onClick={() => (level > 0 ? go(open.slice(0, -1)) : navigate(`/Works?project_id=${projectId}`))}>
          <ArrowLeftIcon size={14} strokeWidth={2.6} />
          {level > 0 ? `Back to ${LEVELS[level - 1].plural}` : 'Back'}
        </button>
      </header>

      {error && <p className="tl-error tl-error--inline">Could not open this level: {error}</p>}

      <LevelSteps level={level} ancestors={data.ancestors} onGo={(i) => go(open.slice(0, i))} />
      <Stats rows={rows} plural={L.plural} />

      <section className="tl-card" aria-label={`${L.plural} timeline`}>
        <div className="tl-scroll">
          <div className="tl-grid">
            <div className="tl-axis">
              <span />
              <div className="tl-axis__bar">
                {axis?.ticks.map((t) => (
                  <span key={t.label + t.left} className="tl-axis__tick" style={{ left: `${t.left}%` }}>{t.label}</span>
                ))}
              </div>
            </div>

            <div className="tl-lanes">
              {axis && (
                <div className="tl-under" aria-hidden="true">
                  {axis.ticks.map((t) => (
                    <i key={t.label + t.left} className={t.shaded ? 'is-shaded' : ''} style={{ left: `${t.left}%`, width: `${t.width}%` }} />
                  ))}
                  {today > axis.lo && today < axis.hi && (
                    <b className="tl-today" style={{ left: `${axis.pos(today)}%` }}><em>Today {dmy(iso(today))}</em></b>
                  )}
                </div>
              )}

              {rows.map((r) => {
                const dated = !!(r.start && r.end)
                const left = dated ? axis.pos(ms(r.start)) : 0
                const width = dated ? Math.max(axis.pos(ms(r.end)) - left, 1.2) : 0
                const pct = r.pct || 0
                const canOpen = drillable && dated
                const isHover = hover?.id === r.id
                const isSel = sel === r.id
                const fade = sel != null && !isSel
                const mid = left + width / 2
                const label = `${r.name}${canOpen ? `, open ${L.drillTo}` : ''}`
                const props = {
                  onClick: () => pick(r), onMouseEnter: (e) => showTip(r, e.currentTarget.closest('.tl-lane').querySelector('.tl-track'), mid), onMouseLeave: () => setHover(null),
                  onFocus: (e) => showTip(r, e.currentTarget.closest('.tl-lane').querySelector('.tl-track'), mid), onBlur: () => setHover(null), 'aria-label': label,
                }
                return (
                  <div key={r.id} className={`tl-lane${isHover ? ' is-hover' : ''}${isSel ? ' is-sel' : ''}`}>
                    <button type="button" className="tl-name" style={{ opacity: fade ? 0.4 : 1 }} {...props}>
                      <span>{r.name}</span>
                      {r.sub && <small>{r.sub}</small>}
                    </button>
                    <div className="tl-track">
                      <button type="button" className="tl-hit" {...props}>
                        {dated ? (
                          <span className="tl-bar" style={{
                            left: `${left}%`, width: `${width}%`, opacity: fade ? 0.3 : 1,
                            transform: `translateY(-50%) scaleY(${isHover || isSel ? 1.14 : 1})`,
                          }}>
                            <span className="tl-bar__done" style={{ width: `${Math.min(pct, 100)}%` }} />
                            {width >= 7 && <span className="tl-bar__pct">{pctText(pct)}</span>}
                          </span>
                        ) : (
                          <span className="tl-none">No schedule dates yet</span>
                        )}
                      </button>
                      {isHover && dated && (
                        <div className="tl-tip" style={hover.style}>
                          <dl>
                            <dt>Start date</dt><dd>= {dmy(r.start)}</dd>
                            <dt>End date</dt><dd>= {dmy(r.end)}</dd>
                            <dt>Planned Progress</dt><dd>= {r.planned != null ? pctText2(r.planned) : '-'}</dd>
                            <dt>Actual Progress</dt><dd>= {pctText2(r.actual != null ? r.actual : pct)}</dd>
                          </dl>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
              {rows.length === 0 && <p className="tl-note tl-note--pad">No schedule rows at this level.</p>}
            </div>
          </div>
        </div>

        <div className="tl-legend">
          <span><i className="tl-legend__done" />Completed</span>
          <span><i className="tl-legend__rem" />Remaining</span>
          <span><i className="tl-legend__today" />Current date</span>
        </div>
      </section>
    </div>
  )
}