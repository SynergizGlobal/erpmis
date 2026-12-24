import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft as ArrowLeftIcon, ChevronRight as ChevronRightIcon, Download as DownloadIcon } from 'lucide-react'
import Dashboard from '../Dashboard/Dashboard'
import { usePageTitle } from '../../context/PageTitleContext'
import { API_BASE_URL } from '../../config'
import './progress-table.css'

const VIEW_TYPES = ['Major Bridge', 'Minor Bridge', 'ROB', 'RUB']

// 3D model viewer: the "3D Model" column shows only when REACT_APP_VIEWER_URL is set in the .env file

const VIEWER_URL = process.env.REACT_APP_VIEWER_URL || 'http://localhost:3000/erpmis/bridge-viewer'

const viewerLink = (projectId, structure) =>
  `${VIEWER_URL}?project=${encodeURIComponent(projectId)}&structure=${encodeURIComponent(structure)}`

const LEVELS = [
  { tab: 'Structure Types', name: 'Structure Type', scope: 'Scope', prog: 'Structure Type Progress' },
  { tab: 'Structure', name: 'Structure', scope: 'Str Scope', prog: 'Structure Progress' },
  { tab: 'Component', name: 'Component', scope: 'Comp Scope', prog: 'Component Progress' },
  { tab: 'Element', name: 'Element', scope: 'Ele Scope', prog: 'Element Progress' },
  { tab: 'Activity', name: 'Activity Name', scope: 'Scope', prog: 'Completed' },
]

const PATH_KEYS = ['structureType', 'structure', 'component', 'element']
const pending = new Map()

// project id: last part of the address (/progress-table/P01), else the one saved by the Works page
function resolveProjectId(pathname) {
  const last = pathname.split('/').filter(Boolean).pop()
  const id = last && last !== 'progress-table' ? last : sessionStorage.getItem('projectId')
  if (id) sessionStorage.setItem('projectId', id)
  return id
}

async function fetchLevel(projectId, ids) {
  const params = { projectId }
  ids.forEach((id, i) => { params[PATH_KEYS[i]] = id })
  let data
  try {
    ;({ data } = await axios.get(`${API_BASE_URL}/progress-table/level`, { params, withCredentials: true }))
  } catch (e) {
    throw new Error(e.response?.data?.error || e.message)
  }
  if (!Array.isArray(data)) throw new Error('The server did not return the progress table data')
  return {
    ancestors: ids.map((id) => ({ id, name: id })),
    rows: data.map((r) => ({ ...r, scope: Number(r.scope) || 0, done: Number(r.done) || 0 })),
  }
}

function loadLevel(projectId, ids) {
  const path = ids.slice(0, PATH_KEYS.length)
  const key = JSON.stringify([projectId, path])
  if (!pending.has(key)) {
    pending.set(key, fetchLevel(projectId, path).finally(() => pending.delete(key)))
  }
  return pending.get(key)
}

async function loadTitle(projectId) {
  try {
    const { data } = await axios.get(`${API_BASE_URL}/execution/project-info`, { params: { projectId }, withCredentials: true })
    return data?.projectName || sessionStorage.getItem('projectName') || ''
  } catch {
    return sessionStorage.getItem('projectName') || ''
  }
}

const pctOf = (r) => (r.scope > 0 ? Math.min(100, (r.done / r.scope) * 100) : 0)

const num = (n, unit) =>
  unit === '%' ? Number(n).toFixed(2) : Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })

const dmy = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('-') : '-')

const isLate = (r) => {
  if (!r.tdc || pctOf(r) >= 100) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return new Date(`${r.tdc.slice(0, 10)}T00:00:00`) < today
}

// completed = green, date passed and not completed = red, started = orange, not started = normal
const tdcClass = (r) => {
  const p = pctOf(r)
  if (p >= 100) return 'is-done'
  if (isLate(r)) return 'is-late'
  return p > 0 ? 'is-wip' : ''
}

function downloadCsv(level, rows) {
  const L = LEVELS[level]
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`
  const lines = [[L.name, 'Unit', L.scope, L.prog, '%', 'TDC'].map(esc).join(',')]
  rows.forEach((r) => {
    lines.push([r.name, r.unit, r.scope, r.done, pctOf(r).toFixed(1), dmy(r.tdc)].map(esc).join(','))
  })
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `progress-table-${L.tab.toLowerCase().replace(/\s+/g, '-')}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// the header and menu stay mounted (same as the Works page); only the table below reloads
export default function ProgressTable() {
  return <Dashboard><ProgressTableContent /></Dashboard>
}

function ProgressTableContent() {
  const navigate = useNavigate()
  const location = useLocation()
  const projectId = resolveProjectId(location.pathname)
  const ids = useMemo(() => (Array.isArray(location.state?.ids) ? location.state.ids : []), [location.state])

  const [data, setData] = useState(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const { saveRouteTitle } = usePageTitle()

  // project name in the top bar, saved per route like the Works page
  useEffect(() => {
    saveRouteTitle(location.pathname, title ? `Progress Table - ${title}` : 'Progress Table')
  }, [title, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!projectId) return undefined
    let live = true
    loadTitle(projectId).then((t) => live && setTitle(t))
    return () => { live = false }
  }, [projectId])

  useEffect(() => {
    if (!projectId) return undefined
    let live = true
    setBusy(true)
    setError(null)
    loadLevel(projectId, ids)
      .then((d) => { if (live) { setData(d); setBusy(false) } })
      .catch((e) => { if (live) { setError(e.message || String(e)); setBusy(false) } })
    return () => { live = false }
  }, [projectId, ids])

  const open = data ? data.ancestors.map((a) => a.id) : ids
  const level = data ? data.ancestors.length : 0
  const rows = data ? data.rows : []
  const go = (list) => navigate(location.pathname, { state: { ids: list } })

  if (!projectId) return <div className="pt-page"><p className="pt-error">No project selected. Open this page from the Works page.</p></div>
  if (error) {
    return (
      <div className="pt-page">
        <p className="pt-error">Could not load the progress table: {error}</p>
        <button type="button" className="pt-up" onClick={() => go([])}>Start again from Structure Types</button>
      </div>
    )
  }
  if (!data) return <div className="pt-page"><p className="pt-note">Loading progress table...</p></div>

  const L = LEVELS[level]
  const last = level === LEVELS.length - 1
  const viewable = Boolean(VIEWER_URL) && level === 1 && VIEW_TYPES.includes(open[0])
  const tabs = level > 0 ? LEVELS.map((lv, i) => ({ lv, i })).filter((o) => o.i <= level) : []

  return (
    <div className="pt-page">
      <div className="pt-head">
        <div className="pt-head__c">
          <h1>{title ? `${title} - Progress Table` : 'Progress Table'}</h1>
        </div>
        <div className="pt-head__r">
          {/* always visible: one level up when drilled in, otherwise back to the previous page */}
          <button type="button" className="pt-up" onClick={() => (level > 0 ? go(open.slice(0, -1)) : navigate(`/Works?project_id=${projectId}`))}>
            <ArrowLeftIcon size={14} strokeWidth={2.6} aria-hidden="true" />
            {level > 0 ? `Back to ${LEVELS[level - 1].tab}` : 'Back'}
          </button>
          <button type="button" className="pt-dl" onClick={() => downloadCsv(level, rows)}>
            <DownloadIcon size={15} strokeWidth={2.4} aria-hidden="true" />
            Download
          </button>
        </div>
      </div>

      {tabs.length > 0 && (
        <div className="pt-tabs" aria-label="Levels">
          {tabs.map(({ lv, i }) => {
            const done = i < level
            return (
              <button
                key={lv.tab}
                type="button"
                className={`pt-tab ${done ? 'is-done' : 'is-cur'}`}
                disabled={!done}
                aria-current={done ? undefined : 'step'}
                onClick={() => go(open.slice(0, i))}
              >
                <span className="pt-tab__t">{i === 0 ? lv.name : lv.tab}</span>
                <span className="pt-tab__s">{done ? data.ancestors[i].name : `${rows.length} ${rows.length === 1 ? 'item' : 'items'}`}</span>
              </button>
            )
          })}
        </div>
      )}

      <div className={`pt-card ${busy ? 'is-busy' : ''}`}>
        <div className="pt-scroll">
          <div
            className="pt-table"
            role="table"
            aria-label={`${L.tab} progress`}
            style={viewable ? { '--pt-cols': 'minmax(230px, 2.4fr) 70px minmax(100px, 1fr) minmax(240px, 2.2fr) 140px 100px 44px' } : undefined}
          >
            <div className="pt-tr pt-th" role="row">
              <div role="columnheader">{L.name}</div>
              <div role="columnheader" className="pt-c">Unit</div>
              <div role="columnheader" className="pt-r">{L.scope}</div>
              <div role="columnheader" className="pt-prog-h">{L.prog}</div>
              <div role="columnheader">TDC/Actual</div>
              {viewable && <div role="columnheader" className="pt-c">3D Model</div>}
              <div role="columnheader" aria-label="Open" />
            </div>

            {rows.length === 0 && <p className="pt-note pt-note--pad">Nothing to show at this level.</p>}

            {rows.map((r) => {
              const pct = pctOf(r)
              return (
                <div key={r.id} className="pt-tr pt-row" role="row">
                  <div role="cell" className="pt-name">
                    {last ? (
                      <span>{r.name}</span>
                    ) : (
                      <button type="button" className="pt-go" onClick={() => go([...open, r.id])}>{r.name}</button>
                    )}
                  </div>
                  <div role="cell" className="pt-c pt-muted">{r.unit}</div>
                  <div role="cell" className="pt-r pt-n">{num(r.scope, r.unit)}</div>
                  <div role="cell" className="pt-prog">
                    <span className="pt-prog__v">{num(r.done, r.unit)}</span>
                    <span className="pt-bar"><span className={`pt-bar__f ${pct >= 100 ? 'is-full' : ''}`} style={{ width: `${pct}%` }} /></span>
                    <span className="pt-prog__p">{pct.toFixed(1)}%</span>
                  </div>
                  <div role="cell"><span className={`pt-tdc ${tdcClass(r)}`}>{dmy(r.tdc)}</span></div>
                  {viewable && (
                    <div role="cell" className="pt-c" style={{ position: 'relative', zIndex: 1 }}>
                      <a className="pt-view" href={viewerLink(projectId, r.name)} target="_blank" rel="noopener noreferrer">View</a>
                    </div>
                  )}
                  <div role="cell" className="pt-arrow">{!last && <ChevronRightIcon size={16} strokeWidth={2.4} aria-hidden="true" />}</div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="pt-foot" style={{ justifyContent: 'flex-end' }}>
          <span className="pt-legend">
            <span><i className="pt-legend__b" />In progress</span>
            <span><i className="pt-legend__g" />Completed</span>
          </span>
        </div>
      </div>
    </div>
  )
}