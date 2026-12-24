import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft as ArrowLeftIcon } from 'lucide-react'
import { Bar, BarChart, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Dashboard from '../Dashboard/Dashboard'
import { usePageTitle } from '../../context/PageTitleContext'
import './issues-overview.css'

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080'

const errorText = (e) => e.response?.data?.error || e.message || 'Request failed'
const cacheKey = (projectId) => `issues-overview-cache:${projectId}`

// the last answer is kept in the browser, so after a refresh the page shows at once and is then updated in the background
function cachedIssues(projectId) {
  try { return JSON.parse(localStorage.getItem(cacheKey(projectId))) } catch { return null }
}

const pending = new Map()

const RESOLVED = ['closed', 'resolved']
const norm = (v) => String(v || '').trim().toLowerCase()

// counts the project's issue rows into the shapes the page draws
function summarize(rows) {
  const status = { raised: 0, assigned: 0, escalated: 0, resolved: 0 }
  const cats = new Map()
  const orgs = new Map()
  rows.forEach((r) => {
    const st = norm(r.status_fk)
    const done = RESOLVED.includes(st)
    const key = done ? 'resolved' : st
    if (key in status) status[key] += 1
    const cat = (r.category_fk || '').trim() || 'Not specified'
    const c = cats.get(cat) || { name: cat, pending: 0, resolved: 0 }
    if (done) c.resolved += 1; else c.pending += 1
    cats.set(cat, c)
    if (!done) {
      const org = (r.other_organization || '').trim() || 'Not specified'
      orgs.set(org, { name: org, pending: (orgs.get(org)?.pending || 0) + 1 })
    }
  })
  return {
    status,
    categories: [...cats.values()].sort((x, y) => x.name.localeCompare(y.name)),
    organizations: [...orgs.values()].sort((x, y) => y.pending - x.pending),
  }
}

// the project-info path differs between setups, so both are tried; an HTML reply (the React index page) is skipped
async function projectNameOf(projectId) {
  for (const path of ['/execution/project-info', '/api/execution/project-info']) {
    try {
      const r = await axios.get(`${API_BASE_URL}${path}`, { params: { projectId }, withCredentials: true })
      const d = Array.isArray(r.data) ? r.data[0] : r.data
      if (d && typeof d === 'object') {
        const name = d.projectName || d.project_name || d.name
        if (name) return name
      }
    } catch { /* try the next path */ }
  }
  return sessionStorage.getItem('projectName') || ''
}

async function fetchIssues(projectId) {
  const [name, issues] = await Promise.allSettled([
    projectNameOf(projectId),
    axios.post(`${API_BASE_URL}/issue/ajax/getIssuesOverview`, { project_id_fk: projectId }, { withCredentials: true }).then((r) => r.data),
  ])
  // the page needs the issues; the project name is optional
  if (issues.status === 'rejected') throw issues.reason
  if (!Array.isArray(issues.value?.issues)) throw new Error('Unexpected response from the server')
  const data = { ...summarize(issues.value.issues), projectName: name.value ?? '' }
  try { localStorage.setItem(cacheKey(projectId), JSON.stringify(data)) } catch { /* ignore */ }
  return data
}

function loadIssues(projectId) {
  if (!pending.has(projectId)) {
    pending.set(projectId, fetchIssues(projectId).finally(() => pending.delete(projectId)))
  }
  return pending.get(projectId)
}

const STATUS = [
  { key: 'raised', label: 'Raised', color: '#1456c0' },
  { key: 'assigned', label: 'Assigned', color: '#f2a65a' },
  { key: 'escalated', label: 'Escalated', color: '#c8102e' },
  { key: 'resolved', label: 'Resolved', color: '#2fa850' },
]
const ORG_COLORS = ['#1456c0', '#e8751a', '#2fa850', '#5b2a9e', '#c8102e']

export default function IssuesOverviewPage() {
  const { projectId } = useParams() // /issues-overview/:projectId
  const navigate = useNavigate()
  const location = useLocation()
  const { saveRouteTitle } = usePageTitle()

  const [data, setData] = useState(() => cachedIssues(projectId))
  const [error, setError] = useState(null)

  // project name in the top bar, saved per route like the Works page
  const title = data?.projectName || ''
  useEffect(() => {
    if (title) saveRouteTitle(location.pathname, <>{title}</>)
  }, [title, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let live = true
    window.scrollTo(0, 0)
    setData(cachedIssues(projectId))
    setError(null)
    loadIssues(projectId)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(errorText(e)))
    return () => { live = false }
  }, [projectId])

  const calc = useMemo(() => {
    if (!data) return null
    const total = STATUS.reduce((a, s) => a + (data.status[s.key] || 0), 0)
    const slices = STATUS.map((s) => ({ ...s, value: data.status[s.key] || 0 }))
    const pending = data.categories.reduce((a, c) => a + c.pending, 0)
    const resolved = data.categories.reduce((a, c) => a + c.resolved, 0)
    return { total, slices, pending, resolved }
  }, [data])

  let body
  if (error && !data) {
    body = <div className="ui-page"><p className="ui-error">Could not load issues: {error}</p></div>
  } else if (!data || !calc) {
    body = <div className="ui-page"><p className="ui-note">Loading issues...</p></div>
  } else {
    body = renderBody()
  }

  return <Dashboard contracts={[]}>{body}</Dashboard>

  function renderBody() {
    const { total, slices, pending, resolved } = calc
    const kpis = [
      { label: 'Total issues', value: total, color: '#0f2d5e' },
      { label: 'Pending', value: pending, color: '#b26a00' },
      { label: 'Resolved', value: resolved, color: '#2fa850' },
    ]

    return (
      <div className="ui-page">
        <div className="ui-head">
          <h1>{title ? `${title} - Issues Overview` : 'Issues Overview'}</h1>
          <button type="button" className="ui-up" onClick={() => navigate(-1)}>
            <ArrowLeftIcon size={14} strokeWidth={2.6} aria-hidden="true" />
            Back
          </button>
        </div>

        {error && <p className="ui-error">Could not refresh, showing the last saved data: {error}</p>}

        <div className="ui-kpis">
          {kpis.map((k) => (
            <div key={k.label} className="ui-kpi" style={{ '--k': k.color }}>
              <span className="ui-kpi__l"><i />{k.label}</span>
              <b>{k.value}</b>
            </div>
          ))}
        </div>

        <div className="ui-row">
          <section className="ui-card ui-card--status">
            <div className="ui-hd"><span className="ui-hd__t">Issue Status</span></div>
            <div className="ui-status">
              <div className="ui-ring">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={total ? slices.filter((s) => s.value > 0) : [{ key: 'none', label: 'No issues', value: 1, color: '#e3eaf5' }]}
                      dataKey="value" nameKey="label" innerRadius="68%" outerRadius="96%" startAngle={90} endAngle={-270}
                      paddingAngle={total > 0 && slices.filter((s) => s.value > 0).length > 1 ? 2 : 0} stroke="none"
                    >
                      {(total ? slices.filter((s) => s.value > 0) : [{ color: '#e3eaf5' }]).map((s, i) => <Cell key={i} fill={s.color} />)}
                    </Pie>
                    {total > 0 && <Tooltip formatter={(v, n) => [v, n]} />}
                  </PieChart>
                </ResponsiveContainer>
                <div className="ui-ring__t"><b>{total}</b><span>Total issues</span></div>
              </div>
              <ul className="ui-legend">
                {slices.map((s) => (
                  <li key={s.key}><i style={{ background: s.color }} /><span>{s.label}</span><b>{s.value}</b></li>
                ))}
              </ul>
            </div>
          </section>

          <section className="ui-card ui-card--cats">
            <div className="ui-hd"><span className="ui-hd__t">Category Wise Issue Status</span></div>
            <div className="ui-tablebox">
              <table className="ui-table">
                <thead>
                  <tr><th>Category</th><th className="ui-r">Pending</th><th className="ui-r">Resolved</th></tr>
                </thead>
                <tbody>
                  {data.categories.map((c) => (
                    <tr key={c.name}>
                      <td className="ui-b">{c.name}</td>
                      <td className="ui-r"><span className="ui-num is-pend">{c.pending}</span></td>
                      <td className="ui-r"><span className="ui-num is-done">{c.resolved}</span></td>
                    </tr>
                  ))}
                  <tr className="ui-total">
                    <td className="ui-b">Total</td>
                    <td className="ui-r ui-b">{pending}</td>
                    <td className="ui-r ui-b">{resolved}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section className="ui-card">
          <div className="ui-hd"><span className="ui-hd__t">Pending Issues with Organizations</span></div>
          <div className="ui-bars">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.organizations} margin={{ top: 26, right: 24, bottom: 4, left: 24 }}>
                <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: '#cbd5e1' }} tick={{ fontSize: 13, fontWeight: 600, fill: '#0f2d5e' }} />
                <YAxis hide allowDecimals={false} domain={[0, 'dataMax']} />
                <Tooltip cursor={{ fill: 'rgba(15,45,94,.06)' }} formatter={(v) => [v, 'Pending issues']} />
                <Bar dataKey="pending" maxBarSize={110} radius={[8, 8, 0, 0]}>
                  {data.organizations.map((o, i) => <Cell key={o.name} fill={ORG_COLORS[i % ORG_COLORS.length]} />)}
                  <LabelList dataKey="pending" position="top" style={{ fontSize: 16, fontWeight: 700, fill: '#0f2d5e' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    )
  }
}