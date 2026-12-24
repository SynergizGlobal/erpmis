import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft as ArrowLeftIcon } from 'lucide-react'
import Dashboard from '../Dashboard/Dashboard'
import { usePageTitle } from '../../context/PageTitleContext'
import './issues.css'

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080'

const errorText = (e) => e.response?.data?.error || e.response?.data?.message || e.message || 'Request failed'
const cacheKey = (projectId, issueId) => `issue-details-cache:${projectId}:${issueId}`

// the last answer is kept in the browser, so after a refresh the page shows at once and is then updated in the background
function cachedIssue(projectId, issueId) {
  try { return JSON.parse(localStorage.getItem(cacheKey(projectId, issueId))) } catch { return null }
}

// the project-info path differs between setups, so both are tried; an HTML reply (the React index page) is skipped
export async function projectNameOf(projectId) {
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

async function fetchIssue(projectId, issueId) {
  // the page needs the issue; the project name is optional
  const [name, issue] = await Promise.allSettled([
    projectNameOf(projectId),
    axios.post(`${API_BASE_URL}/issue/ajax/getPendingIssueDetails`, { project_id_fk: projectId, issue_id: String(issueId) }, { withCredentials: true }).then((r) => r.data),
  ])
  if (issue.status === 'rejected') throw issue.reason
  const r = issue.value
  if (!r || typeof r !== 'object') throw new Error('Issue not found')
  const data = {
    shortDescription: r.title,
    contract: r.contract_short_name,
    hod: r.hod_designation,
    dyHod: r.dyHod_designation,
    category: r.category_fk,
    priority: r.priority_fk,
    reportedBy: r.reported_by,
    pendingWith: r.other_organization,
    assignedTo: r.responsible_person,
    location: r.location,
    reportedOn: r.date,
    actionTaken: r.corrective_measure,
    escalatedTo: r.escalated_to,
    escalationDate: r.escalation_date,
    history: r.history_json,
    attachments: r.attachments,
    projectName: name.value ?? '',
  }
  try { localStorage.setItem(cacheKey(projectId, issueId), JSON.stringify(data)) } catch { /* ignore */ }
  return data
}

// some saved text holds "&amp;" instead of "&"
const decode = (v) => (typeof v === 'string' ? v.replaceAll('&amp;', '&') : v)

const FIELDS = [
  ['Work', 'work'], ['Contract', 'contract'], ['Short Description', 'shortDescription'], ['HOD', 'hod'], ['Dy. HOD', 'dyHod'],
  ['Category', 'category'], ['Priority', 'priority'], ['Reported By', 'reportedBy'], ['Pending with', 'pendingWith'],
  ['Assigned to', 'assignedTo'], ['Location', 'location'], ['Reported On', 'reportedOn'],
]
// attachment names arrive as one comma separated text
const fileNames = (v) => (typeof v === 'string' ? v.split(',').map((x) => x.trim()).filter(Boolean) : [])

// the history may arrive as a list or as JSON text
const historyRows = (v) => {
  if (Array.isArray(v)) return v
  try { return JSON.parse(v) || [] } catch { return [] }
}

const ACTIONS = ['Download', 'Action Taken', 'Escalation History', 'Issue History', 'Attachments']

// the details of one issue. The Pending Issues page shows this in place, so the address stays /issue-pending/<project>
export function IssueDetailsContent({ projectId, issueId }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { saveRouteTitle } = usePageTitle()

  const [d, setD] = useState(() => cachedIssue(projectId, issueId))
  const [error, setError] = useState(null)
  const [pinned, setPinned] = useState(null) // popup opened by a click: it stays and has a Close button
  const [hovered, setHovered] = useState(null) // popup shown while the cursor is on its button

  const title = d?.projectName || ''

  // project name in the top bar, saved per route like the Works page
  useEffect(() => {
    if (title) saveRouteTitle(location.pathname, <>{title}</>)
  }, [title, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let live = true
    window.scrollTo(0, 0)
    setD(cachedIssue(projectId, issueId))
    setError(null)
    setPinned(null)
    setHovered(null)
    fetchIssue(projectId, issueId)
      .then((x) => live && setD(x))
      .catch((e) => live && setError(errorText(e)))
    return () => { live = false }
  }, [projectId, issueId])

  const closePopup = () => {
    setPinned(null)
    setHovered(null)
  }
  const hover = (name) => ({ onMouseEnter: () => setHovered(name), onMouseLeave: () => setHovered(null) })

  // Update opens the Edit Issue form of this issue (same address as the live site: /updateforms/issues/issuesform/<issue id>)
  // Download saves the Word report of this issue, from the existing /api/issues-details-report/generate/<issue id>
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState(null)
  const downloadReport = async () => {
    setDownloading(true)
    setDownloadError(null)
    try {
      const r = await axios.post(`${API_BASE_URL}/api/issues-details-report/generate/${encodeURIComponent(issueId)}`, null, {
        responseType: 'blob',
        withCredentials: true,
      })
      const match = /filename="?([^";]+)"?/i.exec(r.headers['content-disposition'] || '')
      const url = URL.createObjectURL(r.data)
      const a = document.createElement('a')
      a.href = url
      a.download = match ? match[1] : `Issue_Details_${issueId}.docx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      setDownloadError(e.response?.status ? `Report could not be created (status ${e.response.status})` : errorText(e))
    } finally {
      setDownloading(false)
    }
  }

  // Update opens the Edit Issue form of this issue (same address as the live site: /updateforms/issues/issuesform/<issue id>)
  const onAction = (name) => {
    if (name === 'Update') navigate(`/updateforms/issues/issuesform/${issueId}`)
    if (name === 'Download') downloadReport()
    if (['Action Taken', 'Escalation History', 'Issue History'].includes(name)) {
      if (pinned === name) closePopup()
      else setPinned(name)
    }
  }

  if (error && !d) return <div className="ip-page"><p className="ip-error">Could not load the issue: {error}</p></div>
  if (!d) return <div className="ip-page"><p className="ip-note">Loading issue...</p></div>

  const shown = pinned || hovered

  return (
    <div className="ip-page">
      <div className="ip-head">
        <h1>{title ? `${title} - Issue Details` : 'Issue Details'}</h1>
        <button type="button" className="ip-up" onClick={() => navigate(-1)}>
          <ArrowLeftIcon size={14} strokeWidth={2.6} aria-hidden="true" />
          Back
        </button>
      </div>

      {downloadError && <p className="ip-error">{downloadError}</p>}
      {error && <p className="ip-error">Could not refresh, showing the last saved data: {error}</p>}

      {shown === 'Issue History' && (
        <div className={`ip-hist ${pinned ? '' : 'is-peek'}`} role="dialog" aria-label="Issue History">
          <div className="ip-hist__hd">
            <b>Issue History</b>
            {pinned && <button type="button" className="ip-tip__x" onClick={closePopup}>Close</button>}
          </div>
          <div className="ip-hist__body">
            <table>
              <thead>
                <tr><th>Sr. No.</th><th>Created Date</th><th>Status</th><th>Comment</th><th>Updated By</th></tr>
              </thead>
              <tbody>
                {historyRows(d.history).map((h, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td className="is-nw">{h.createdDate || '—'}</td>
                    <td>{h.status || '—'}</td>
                    <td>{decode(h.comment) || '—'}</td>
                    <td>{h.updatedBy || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {historyRows(d.history).length === 0 && <p className="ip-note ip-empty">No history is recorded.</p>}
          </div>
        </div>
      )}

      {shown === 'Escalation History' && (
        <div className={`ip-hist ${pinned ? '' : 'is-peek'}`} role="dialog" aria-label="Escalation History">
          <div className="ip-hist__hd">
            <b>Escalation History</b>
            {pinned && <button type="button" className="ip-tip__x" onClick={closePopup}>Close</button>}
          </div>
          <div className="ip-hist__body">
            {d.escalatedTo || d.escalationDate ? (
              <table>
                <thead>
                  <tr><th>Sr. No.</th><th>Escalation Date</th><th>Escalated To</th></tr>
                </thead>
                <tbody>
                  <tr><td>1</td><td>{d.escalationDate || '—'}</td><td>{d.escalatedTo || '—'}</td></tr>
                </tbody>
              </table>
            ) : <p className="ip-note ip-empty">No escalation is recorded.</p>}
          </div>
        </div>
      )}

      <section className="ip-card">
        <div className="ip-hd">
          <span className="ip-hd__t">Issue Details</span>
        </div>
        <div className="ip-dbody">
          <dl className="ip-fields">
            {FIELDS.map(([label, key]) => (
              <div className="ip-f" key={key}>
                <dt>{label}</dt>
                <dd>
                  {key === 'priority' && d[key]
                    ? <span className={`ip-pri is-${String(d[key]).toLowerCase()}`}>{d[key]}</span>
                    : (decode(key === 'work' ? title : d[key]) || '—')}
                </dd>
              </div>
            ))}
          </dl>
          <div className="ip-side">
            <button type="button" className="ip-btn is-pri" onClick={() => onAction('Update')}>Update</button>
            {ACTIONS.map((a) => {
              const isAction = a === 'Action Taken'
              const button = (
                <button key={a} type="button" className="ip-btn" disabled={a === 'Download' && downloading} onClick={() => onAction(a)} {...(a.endsWith('History') ? hover(a) : {})}>{a === 'Download' && downloading ? 'Downloading...' : a}</button>
              )
              if (!isAction) return button
              // hovering shows the message box; a click keeps it open until Close or a second click
              return (
                <div className="ip-tip" key={a} {...hover(a)}>
                  {button}
                  {shown === a && (
                    <div className="ip-tip__box" role="dialog" aria-label="Action Taken">
                      <p>{decode(d.actionTaken) || 'No action taken is recorded.'}</p>
                      {pinned === a && <button type="button" className="ip-tip__x" onClick={closePopup}>Close</button>}
                    </div>
                  )}
                </div>
              )
            })}
            <div className="ip-att">
              <b>Attachments</b>
              {fileNames(d.attachments).length === 0
                ? <span>No Attachment is provided</span>
                : fileNames(d.attachments).map((f) => <span key={f}>{f}</span>)}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

// the old address /issue-details/<project> still works: it shows the same page, or goes back to the list when no issue was chosen
export default function IssueDetailsPage() {
  const { projectId } = useParams()
  const issueId = useLocation().state?.issueId ?? null
  if (issueId == null) return <Navigate to={`/issue-pending/${projectId}`} replace />
  return <Dashboard contracts={[]}><IssueDetailsContent projectId={projectId} issueId={issueId} /></Dashboard>
}