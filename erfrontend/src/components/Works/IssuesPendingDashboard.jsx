import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft as ArrowLeftIcon } from 'lucide-react'
import Dashboard from '../Dashboard/Dashboard'
import { usePageTitle } from '../../context/PageTitleContext'
import { IssueDetailsContent, projectNameOf } from './IssueDetailsPage'
import './issues.css'

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080'

const errorText = (e) => e.response?.data?.error || e.message || 'Request failed'
const cacheKey = (projectId) => `issue-pending-cache:${projectId}`

// the last answer is kept in the browser, so after a refresh the page shows at once and is then updated in the background
function cachedIssues(projectId) {
  try { return JSON.parse(localStorage.getItem(cacheKey(projectId))) } catch { return null }
}

async function fetchIssues(projectId) {
  // the page needs the issues; the project name is optional
  const [name, issues] = await Promise.allSettled([
    projectNameOf(projectId),
    axios.post(`${API_BASE_URL}/issue/ajax/getPendingIssues`, { project_id_fk: projectId }, { withCredentials: true }).then((r) => r.data),
  ])
  if (issues.status === 'rejected') throw issues.reason
  if (!Array.isArray(issues.value)) throw new Error('Unexpected response from the server')
  const rows = issues.value.map((r) => ({
    id: r.issue_id,
    category: r.category_fk,
    title: r.title,
    description: r.description,
    raisedDate: r.created_date,
    location: r.location,
    status: r.status_fk,
    structureType: r.structure_type,
    structure: r.structure,
  }))
  const data = { projectName: name.value ?? '', rows }
  try { localStorage.setItem(cacheKey(projectId), JSON.stringify(data)) } catch { /* ignore */ }
  return data
}

const SIZES = [5, 10, 25, 50]

function pageList(cur, last) {
  const set = new Set([1, last, cur - 1, cur, cur + 1])
  const nums = [...set].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b)
  const out = []
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push(`gap${n}`)
    out.push(n)
  })
  return out
}

// issues that differ only in structure become one row
function groupIssues(rows) {
  const map = new Map()
  rows.forEach((r) => {
    const key = JSON.stringify([r.category, r.title, r.description, r.raisedDate, r.location, r.structureType, r.status])
    if (!map.has(key)) map.set(key, { key, items: [] })
    map.get(key).items.push(r)
  })
  return [...map.values()]
}

const chipClass = (c) => (c === 'Land Acquisition' ? 'is-land' : c === 'Execution' ? 'is-exec' : 'is-other')

export default function IssuesPendingDashboard() {
  const { projectId } = useParams() // /issue-pending/:projectId
  const navigate = useNavigate()
  const location = useLocation()
  const { saveRouteTitle } = usePageTitle()

  const [data, setData] = useState(() => cachedIssues(projectId))
  const [error, setError] = useState(null)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [picked, setPicked] = useState({}) // chosen structure of each merged row

  // the chosen issue travels in the history entry, so the address stays /issue-pending/<project> (refresh and Back both work)
  const issueId = location.state?.issueId ?? null
  const rows = data?.rows ?? null
  const title = data?.projectName || ''

  // project name in the top bar, saved per route like the Works page
  useEffect(() => {
    if (title) saveRouteTitle(location.pathname, <>{title}</>)
  }, [title, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let live = true
    window.scrollTo(0, 0)
    setData(cachedIssues(projectId))
    setError(null)
    setPage(1)
    setPicked({})
    fetchIssues(projectId)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(errorText(e)))
    return () => { live = false }
  }, [projectId])

  const groups = useMemo(() => groupIssues(rows || []), [rows])
  const total = groups.length
  const last = Math.max(1, Math.ceil(total / size))
  const cur = Math.min(page, last)
  const from = (cur - 1) * size
  const shown = groups.slice(from, from + size)

  let body
  if (issueId != null) {
    body = <IssueDetailsContent projectId={projectId} issueId={issueId} />
  } else if (error && !rows) {
    body = <div className="ip-page"><p className="ip-error">Could not load pending issues: {error}</p></div>
  } else if (!rows) {
    body = <div className="ip-page"><p className="ip-note">Loading pending issues...</p></div>
  } else {
    body = renderBody()
  }

  return <Dashboard contracts={[]}>{body}</Dashboard>

  function renderRow({ key, items }, i) {
    const index = items[picked[key]] ? picked[key] : 0
    const r = items[index]
    return (
      <div className="ip-tr ip-body" role="row" key={key}>
        <div className="is-c is-no" role="cell">{from + i + 1}</div>
        <div role="cell"><span className={`ip-chip ${chipClass(r.category)}`}>{r.category}</span></div>
        <div className="is-title" role="cell">{r.title}</div>
        <div className="is-desc" role="cell">{r.description}</div>
        <div className="is-nw" role="cell">{r.raisedDate || '—'}</div>
        <div className="is-nw" role="cell">{r.location || '—'}</div>
        <div role="cell">{r.structureType || '—'}</div>
        <div role="cell">
          {items.length > 1 ? (
            <select
              className="ip-sel"
              aria-label="Structure"
              value={index}
              onChange={(e) => setPicked({ ...picked, [key]: Number(e.target.value) })}
            >
              {items.map((item, n) => <option key={n} value={n}>{item.structure || '—'}</option>)}
            </select>
          ) : (r.structure || '—')}
        </div>
        <div role="cell">{r.status || '—'}</div>
        <div className="is-c" role="cell">
          <button type="button" className="ip-det" onClick={() => navigate(`/issue-pending/${projectId}`, { state: { issueId: r.id } })}>Details</button>
        </div>
      </div>
    )
  }

  function renderBody() {
    return (
      <div className="ip-page ip-page--fill">
        <div className="ip-head">
          <h1>{title ? `${title} - Pending Issues` : 'Pending Issues'}</h1>
          <button type="button" className="ip-up" onClick={() => navigate(-1)}>
            <ArrowLeftIcon size={14} strokeWidth={2.6} aria-hidden="true" />
            Back
          </button>
        </div>

        {error && <p className="ip-error">Could not refresh, showing the last saved data: {error}</p>}

        <section className="ip-card">
          <div className="ip-hd">
            <span className="ip-hd__t">Pending Issues</span>
          </div>
          <div className="ip-xs">
            <div className="ip-scroll" role="table" aria-label="Pending issues">
              <div className="ip-tr ip-th" role="row">
                <div className="is-c" role="columnheader">S No.</div>
                <div role="columnheader">Category</div>
                <div role="columnheader">Sub Category</div>
                <div role="columnheader">Description</div>
                <div role="columnheader">Raised Date</div>
                <div role="columnheader">Location</div>
                <div role="columnheader">Structure Type</div>
                <div role="columnheader">Structure</div>
                <div role="columnheader">Status</div>
                <div className="is-c" role="columnheader">Action</div>
              </div>
              {rows.length === 0 && <p className="ip-note ip-empty">No pending issues.</p>}
              {shown.map(renderRow)}
            </div>
          </div>
          {total > 0 && (
            <nav className="ip-pg" aria-label="Pagination">
              <span className="ip-pg__i">Showing {from + 1}-{from + shown.length} of {total}</span>
              <label className="ip-pg__s">Rows per page
                <select value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1) }}>
                  {SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <span className="ip-pg__b">
                <button type="button" disabled={cur === 1} onClick={() => setPage(cur - 1)}>Previous</button>
                {pageList(cur, last).map((n) => (typeof n === 'string'
                  ? <span key={n} className="ip-pg__g">...</span>
                  : <button key={n} type="button" className={n === cur ? 'is-on' : ''} aria-current={n === cur ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>))}
                <button type="button" disabled={cur === last} onClick={() => setPage(cur + 1)}>Next</button>
              </span>
            </nav>
          )}
        </section>
      </div>
    )
  }
}