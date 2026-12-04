import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate,useParams } from 'react-router-dom'
import axios from 'axios'
import Dashboard from "../Dashboard/Dashboard";
import { cachedReport, fetchReport, fetchStructure } from '../../api/exceptionApi'
import './ExceptionReport.css'
import { usePageTitle } from "../../context/PageTitleContext";

function Svg({ size = 20, children, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  )
}

const SearchIcon = (p) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
)

const ResetIcon = (p) => (
  <Svg {...p}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </Svg>
)

const SortIcon = (p) => (
  <Svg {...p}>
    <path d="m8 9 4-4 4 4" />
    <path d="m8 15 4 4 4-4" />
  </Svg>
)

const InfoIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <path d="M12 8h.01" />
  </Svg>
)

const CheckCircleIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12 3 3 5-6" />
  </Svg>
)

const ClipboardIcon = (p) => (
  <Svg {...p}>
    <rect x="6" y="4" width="12" height="17" rx="2" />
    <path d="M9 4h6v3H9z" />
    <path d="M9 12h6M9 16h4" />
  </Svg>
)

const BridgeIcon = (p) => (
  <Svg {...p}>
    <path d="M2 18h20" />
    <path d="M4 18c0-5 3.5-8 8-8s8 3 8 8" />
    <path d="M7 11v7M12 10v8M17 11v7" />
    <path d="M2 8h20" />
  </Svg>
)

const AlertIcon = ({ size = 32, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" {...p}>
    <circle cx="16" cy="16" r="14" fill="currentColor" />
    <path d="M16 9v9" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    <circle cx="16" cy="23" r="1.8" fill="#fff" />
  </svg>
)

const DocumentIcon = ({ size = 32, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" {...p}>
    <path d="M8 3h11l6 6v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="currentColor" />
    <path d="M19 3v6h6" fill="#fff" fillOpacity=".35" />
    <path d="M10.5 16h11M10.5 20h11M10.5 24h7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

const DocumentLinesIcon = ({ size = 32, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" {...p}>
    <path d="M8 3h11l6 6v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="currentColor" />
    <path d="M19 3v6h6" fill="#fff" fillOpacity=".35" />
    <path d="M10.5 14h11M10.5 18h11M10.5 22h11M10.5 26h6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
)

const BarrierIcon = ({ size = 32, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" {...p}>
    <path d="M4 8h24v8H4z" fill="currentColor" />
    <path d="M10 8 6 16M17 8l-4 8M24 8l-4 8" stroke="#fff" strokeWidth="2.4" />
    <path d="M7 16v10M25 16v10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <path d="M3 26h8M21 26h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
)

const FrontIcon = ({ size = 26, ...p }) => (
  <Svg size={size} {...p}>
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4h6v3H9z" />
    <path d="m9 14 2.2 2.2L15.5 12" />
  </Svg>
)

const UtilityIcon = ({ size = 26, ...p }) => (
  <Svg size={size} {...p}>
    <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
    <path d="M19 20v-5" />
  </Svg>
)

const DrawingIcon = ({ size = 26, ...p }) => (
  <Svg size={size} {...p}>
    <path d="M7 3h8l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
    <path d="M15 3v4h4M9 12h6M9 16h6" />
  </Svg>
)

const IssueIcon = ({ size = 28, ...p }) => <AlertIcon size={size} {...p} />

const CloseIcon = (p) => (
  <Svg {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Svg>
)

const BackIcon = (p) => (
  <Svg {...p}>
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </Svg>
)

const EyeIcon = (p) => (
  <Svg {...p}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
)

function cachedProjectName(projectId) {
  try {
    const fromHost = sessionStorage.getItem('projectName')
    if (fromHost) return fromHost
    return JSON.parse(localStorage.getItem(`execution-overview-cache:${projectId}`))?.projectName || ''
  } catch {
    return ''
  }
}

const asList = (d) => {
  if (Array.isArray(d)) return d
  if (d && typeof d === 'object') {
    for (const v of Object.values(d)) if (Array.isArray(v)) return v
  }
  return []
}

const nameOf = (item, projectId) => {
  const id = String(projectId).toLowerCase()
  const entries = Object.entries(item || {})
  if (!entries.some(([, v]) => String(v).toLowerCase() === id)) return ''
  const pick =
    entries.find(([k, v]) => /project.*name|name.*project/i.test(k) && typeof v === 'string') ||
    entries.find(([k, v]) => /name/i.test(k) && typeof v === 'string')
  return pick ? pick[1] : ''
}

const fetchProjectName = async (projectId) => {
  const root = window.location.pathname.split('/')[1]
  const { data } = await axios.get(`/${root}/projects/api/getProjectList`, { withCredentials: true })
  for (const item of asList(data)) {
    const name = nameOf(item, projectId)
    if (name) return name
  }
  return ''
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatDate(iso) {
  if (!iso) return '–'
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return '–'
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}`
}

function isStarted(s) {
  const pct = s.actual != null ? Number(s.actual) : 0
  const kmVal = s.actualKm != null ? Number(s.actualKm) : 0
  return pct > 0 || kmVal > 0
}

function tdcClass(s) {
  if (!s.tdc) return ''
  if (s.actual != null && Number(s.actual) >= 100) return 'er-tdc--done'

  const [y, m, d] = s.tdc.split('-').map(Number)
  if (!y || !m || !d) return ''

  const due = new Date(y, m - 1, d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (due < today) return 'er-tdc--late'
  if (isStarted(s)) return 'er-tdc--ongoing'
  return ''
}

const fmt = (n, unit) =>
  n == null ? 'N/A' : unit === 'm' ? String(+Number(n).toFixed(2)) : Number(n).toFixed(1)

const percent = (part, total) =>
  !total ? 0 : Math.round((Number(part) / Number(total)) * 100)

function frontStatus(s) {
  if (s.frontTotal == null) return 'N/A'
  if (s.frontAvailable <= 0) return 'Not Available'
  if (s.frontAvailable >= s.frontTotal) return 'Available'
  return 'Partially Available'
}

function utilityStatus(s) {
  if (!s.utilityTotal) return 'Not Required'
  if (s.utilityDone >= s.utilityTotal) return 'Completed'
  if (s.utilityDone <= 0) return 'Pending'
  return 'In Progress'
}

function drawingStatus(s) {
  if (s.generalDrawing == null && s.detailedDrawing == null) return null
  return s.generalDrawing === 'Under Review' || s.detailedDrawing === 'Under Review'
    ? 'Under Review'
    : 'Approved'
}

const FRONT_OPTIONS = ['Available', 'Partially Available', 'Not Available', 'N/A']
const UTILITY_OPTIONS = ['Completed', 'In Progress', 'Pending', 'Not Required']
const DRAWING_OPTIONS = ['Approved', 'Under Review']
const EXCEPTION_OPTIONS = ['Drawing Pending', 'Open Issues', 'On Track']

function tone(status) {
  switch (status) {
    case 'Available':
    case 'Completed':
      return 'green'
    case 'Not Available':
      return 'red'
    case 'Partially Available':
    case 'In Progress':
    case 'Pending':
    case 'Not Started':
      return 'orange'
    default:
      return 'gray'
  }
}

function StatusDot({ status }) {
  if (status == null) return <span className="er-muted">–</span>
  return (
    <span className="er-status">
      <span className={`er-dot er-dot--${tone(status)}`} />
      {status}
    </span>
  )
}

function DrawingCell({ status }) {
  if (status == null) return <span>Not Available</span>
  const ok = status === 'Approved'
  return (
    <span className="er-status">
      <span className={`er-dot er-dot--${ok ? 'green' : 'red'}`} />
      {status}
    </span>
  )
}

const EXCEPTION_TONE = {
  'Drawing Pending': 'red',
  'Open Issues': 'amber',
  'On Track': 'green',
}

function ExceptionPill({ value }) {
  if (value == null) return <span className="er-muted">–</span>
  return <span className={`er-pill er-pill--${EXCEPTION_TONE[value] || 'gray'}`}>{value}</span>
}

function ProgressBar({ value, color = 'blue' }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <span className="er-bar" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <span className={`er-bar__fill er-bar__fill--${color}`} style={{ width: `${v}%` }} />
    </span>
  )
}

function Badge({ children, tone: t = 'green' }) {
  return <span className={`er-badge er-badge--${t}`}>{children}</span>
}

function KpiCards({ summary }) {
  const cards = [
    { key: 'structures', label: 'Structures Monitored', value: summary.structuresMonitored, tone: 'blue', icon: <BridgeIcon size={34} /> },
    { key: 'critical', label: 'Critical Exceptions', value: summary.criticalExceptions, tone: 'red', icon: <AlertIcon /> },
    { key: 'general', label: 'General Drawings Pending', value: summary.generalDrawingsPending, tone: 'blue', icon: <DocumentIcon /> },
    { key: 'detailed', label: 'Detailed Drawings Pending', value: summary.detailedDrawingsPending, tone: 'indigo', icon: <DocumentLinesIcon /> },
    { key: 'utility', label: 'Utility Shifting Impacted', value: summary.utilityShiftingImpacted, tone: 'indigo', icon: <BarrierIcon /> },
  ]

  return (
    <section className="er-kpis" aria-label="Summary">
      {cards.map((c) => (
        <div key={c.key} className={`er-kpi er-kpi--${c.tone}`}>
          <div className="er-kpi__icon">{c.icon}</div>
          <div className="er-kpi__body">
            <div className="er-kpi__label">{c.label}</div>
            <div className="er-kpi__value">{c.value ?? '–'}</div>
          </div>
        </div>
      ))}
    </section>
  )
}

function Field({ label, hint, children }) {
  return (
    <label className="er-field">
      <span className="er-field__label">
        {label}
        {hint && (
          <span className="er-field__hint" title={hint}>
            <InfoIcon size={12} />
          </span>
        )}
      </span>
      {children}
    </label>
  )
}

function Select({ value, onChange, options, allLabel = 'All' }) {
  return (
    <select className="er-select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="All">{allLabel}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  )
}

function FilterBar({ filters, set, options, onReset }) {
  return (
    <section className="er-filters" aria-label="Filters">
      <Field label="Structure Type">
        <Select value={filters.type} onChange={(v) => set('type', v)} options={options.types} />
      </Field>

      <Field label="Structure / Chainage">
        <span className="er-search">
          <SearchIcon size={16} />
          <input
            type="search"
            placeholder="Search structure or chainage..."
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
          />
        </span>
      </Field>

      <Field label="Drawing Status">
        <Select value={filters.drawing} onChange={(v) => set('drawing', v)} options={options.drawing} />
      </Field>

      <Field label="Front Availability" hint="Available length / total scope length (km)">
        <Select value={filters.front} onChange={(v) => set('front', v)} options={options.front} />
      </Field>

      <Field label="Utility Shifting">
        <Select value={filters.utility} onChange={(v) => set('utility', v)} options={options.utility} />
      </Field>

      <Field label="Exception Category">
        <Select value={filters.exception} onChange={(v) => set('exception', v)} options={options.exception} />
      </Field>

      <button type="button" className="er-btn er-btn--outline er-filters__reset" onClick={onReset}>
        <ResetIcon size={18} />
        Reset Filters
      </button>
    </section>
  )
}

function usePaged(items, size) {
  const [page, setPage] = useState(1)
  useEffect(() => { setPage(1) }, [items])
  const pages = Math.max(1, Math.ceil(items.length / size))
  const cur = Math.min(page, pages)
  const offset = (cur - 1) * size
  return { slice: items.slice(offset, offset + size), page: cur, pages, offset, size, total: items.length, setPage }
}

function Pager({ pg }) {
  if (pg.pages <= 1) return null
  const from = pg.offset + 1
  const to = Math.min(pg.offset + pg.size, pg.total)
  return (
    <div className="er-pager">
      <span className="er-pager__info">{from}–{to} of {pg.total}</span>
      <button type="button" className="er-btn er-btn--outline er-btn--xs" disabled={pg.page <= 1}
              onClick={() => pg.setPage(pg.page - 1)}>Previous</button>
      <span className="er-pager__page">Page {pg.page} of {pg.pages}</span>
      <button type="button" className="er-btn er-btn--outline er-btn--xs" disabled={pg.page >= pg.pages}
              onClick={() => pg.setPage(pg.page + 1)}>Next</button>
    </div>
  )
}

const COLUMNS = [
  { key: 'no', label: '#', sortable: false },
  { key: 'type', label: 'Structure Type', sortable: true },
  { key: 'name', label: 'Structure / Chainage', sortable: true },
  { key: 'front', label: 'Front Available (km)', sortable: true },
  { key: 'utility', label: 'Utility Shifting (km)', sortable: true },
  { key: 'generalDrawing', label: 'General Drawing', sortable: true },
  { key: 'detailedDrawing', label: 'Detailed Drawing', sortable: true },
  { key: 'issues', label: 'Issues', sortable: true },
  { key: 'scope', label: 'Scope', sortable: true },
  { key: 'actual', label: 'Actual Progress', sortable: true },
  { key: 'tdc', label: 'TDC', sortable: true },
  { key: 'actions', label: 'Action', sortable: false },
]

function sortValue(s, key) {
  switch (key) {
    case 'front':
      return s.frontTotal == null ? -1 : s.frontAvailable
    case 'utility':
      return s.utilityDone ?? -1
    default:
      return s[key] ?? ''
  }
}

function ExceptionTable({ rows, sort, onSort, onView }) {
  const pg = usePaged(rows, 25)

  return (
    <section className="er-tablecard">
      <div className="er-tablewrap">
        <table className="er-table">
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th
                  key={c.key}
                  className={`er-th er-th--${c.key}`}
                  aria-sort={
                    sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined
                  }
                >
                  {c.sortable ? (
                    <button type="button" className="er-th__btn" onClick={() => onSort(c.key)}>
                      {c.label}
                      <SortIcon size={13} />
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="er-empty">
                  No structures match the selected filters.
                </td>
              </tr>
            )}
            {pg.slice.map((s, i) => (
              <tr key={s.id}>
                <td>{pg.offset + i + 1}</td>
                <td>{s.type}</td>
                <td>{s.name}</td>
                <td>
                  {s.frontTotal == null ? (
                    <button type="button" className="er-link" onClick={() => onView(s.id, 'front')}>N/A</button>
                  ) : (
                    <button type="button" className="er-link" onClick={() => onView(s.id, 'front')}>
                      {fmt(s.frontAvailable, s.unit)} / {fmt(s.frontTotal, s.unit)}{s.unit === 'm' ? ' m' : ''}
                    </button>
                  )}
                </td>
                <td>
                  {s.utilityTotal == null ? (
                    <span className="er-muted">–</span>
                  ) : (
                    <button type="button" className="er-link" onClick={() => onView(s.id, 'utility')}>
                      {fmt(s.utilityDone, s.unit)} / {fmt(s.utilityTotal, s.unit)}{s.unit === 'm' ? ' m' : ''}
                    </button>
                  )}
                </td>
                <td><DrawingCell status={s.generalDrawing} /></td>
                <td><DrawingCell status={s.detailedDrawing} /></td>
                <td className={s.issues > 0 ? 'er-issues er-issues--has' : 'er-issues'}>{s.issues}</td>
                <td>{s.scope ?? '–'}</td>
                <td>
                  {s.actual == null ? (
                    <span className="er-muted">–</span>
                  ) : (
                    <span className="er-progress">
                      <span className="er-progress__num">{s.actualKm != null ? `${+Number(s.actualKm).toFixed(2)} km` : `${s.actual}%`}</span>
                      <ProgressBar value={s.actual} color="blue" />
                    </span>
                  )}
                </td>
                <td className={tdcClass(s)}>{formatDate(s.tdc)}</td>
                <td>
                  <button
                    type="button"
                    className="er-btn er-btn--outline er-btn--xs"
                    aria-label={`View details for ${s.name}`}
                    onClick={() => onView(s.id)}
                  >
                    <EyeIcon size={14} /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager pg={pg} />
    </section>
  )
}

const range = (n) => (n == null ? '–' : n)

function FrontPanel({ data, active }) {
  const pct = percent(data.available, data.total)
  const pg = usePaged(data.segments, 10)
  return (
    <section id="panel-front" className={`er-panel ${active ? 'er-panel--active' : ''}`}>
      <div className="er-panel__head">
        <span className="er-panel__icon er-panel__icon--blue"><FrontIcon /></span>
        <h2 className="er-panel__title">Front Availability</h2>
      </div>

      {data.total != null && (
        <div className="er-meter">
          <span className="er-meter__text">
            {fmt(data.available, data.unit)} / {fmt(data.total, data.unit)} {data.unit} <small>({pct}%)</small>
          </span>
          <ProgressBar value={pct} color="blue" />
        </div>
      )}

      <table className="er-mini">
        <thead>
          <tr>
            <th>#</th><th>Chainage From</th><th>Chainage To</th><th>Length ({data.unit})</th><th>Status</th><th>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {data.segments.length === 0 && (
            <tr><td colSpan={6} className="er-mini__empty">No chainage-wise records for this structure.</td></tr>
          )}
          {pg.slice.map((r, i) => (
            <tr key={i}>
              <td>{pg.offset + i + 1}</td>
              <td>{range(r.from)}</td>
              <td>{range(r.to)}</td>
              <td>{r.length == null ? 'N/A' : String(+Number(r.length).toFixed(3))}</td>
              <td><StatusDot status={r.status} /></td>
              <td>{r.remarks}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pager pg={pg} />
    </section>
  )
}

function UtilityPanel({ data, active }) {
  const pct = percent(data.done, data.total)
  const pg = usePaged(data.segments, 10)
  return (
    <section id="panel-utility" className={`er-panel ${active ? 'er-panel--active' : ''}`}>
      <div className="er-panel__head">
        <span className="er-panel__icon er-panel__icon--blue"><UtilityIcon /></span>
        <h2 className="er-panel__title">Utility Shifting</h2>
      </div>

      {data.total > 0 && (
        <div className="er-meter">
          <span className="er-meter__text er-meter__text--amber">
            {fmt(data.done, data.unit)} / {fmt(data.total, data.unit)} {data.unit} <small>({pct}%)</small>
          </span>
          <ProgressBar value={pct} color="orange" />
        </div>
      )}

      <table className="er-mini">
        <thead>
          <tr>
            <th>#</th><th>Chainage From</th><th>Chainage To</th><th>Length ({data.unit})</th><th>Status</th><th>Utility Type</th><th>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {data.segments.length === 0 && (
            <tr><td colSpan={7} className="er-mini__empty">No utility records for this structure.</td></tr>
          )}
          {pg.slice.map((r, i) => (
            <tr key={i}>
              <td>{pg.offset + i + 1}</td>
              <td>{range(r.from)}</td>
              <td>{range(r.to)}</td>
              <td>{r.length == null ? 'N/A' : String(+Number(r.length).toFixed(3))}</td>
              <td><StatusDot status={r.status} /></td>
              <td>{r.type}</td>
              <td>{r.remarks}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pager pg={pg} />
    </section>
  )
}

function DrawingBlock({ title, block }) {
  const ok = block.status === 'Approved'
  return (
    <div className="er-drawblock">
      <div className="er-drawblock__head">
        <h3>{title}</h3>
        {block.status == null ? (
          <Badge tone="gray">Not Available</Badge>
        ) : (
          <Badge tone={ok ? 'green' : 'red'}>● {block.status}</Badge>
        )}
      </div>
      <table className="er-mini">
        <thead>
          <tr><th>Structure</th><th>Drawing Category</th><th>Total</th><th>Approved</th><th>Pending</th><th>Remarks</th></tr>
        </thead>
        <tbody>
          {block.rows.length === 0 && (
            <tr><td colSpan={6} className="er-mini__empty">No drawings recorded for this structure.</td></tr>
          )}
          {block.rows.map((r) => (
            <tr key={r.category}>
              <td>{r.structure}</td>
              <td>{r.category}</td>
              <td>{r.total}</td>
              <td>{r.approved}</td>
              <td className={r.pending > 0 ? 'er-neg' : ''}>{r.pending}</td>
              <td className={r.pending > 0 ? 'er-neg' : ''}>{r.remarks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DrawingsPanel({ general, detailed, activeTab }) {
  const active = activeTab === 'general' || activeTab === 'detailed'
  return (
    <section id="panel-drawings" className={`er-panel ${active ? 'er-panel--active' : ''}`}>
      <div className="er-panel__head">
        <span className="er-panel__icon er-panel__icon--blue"><DrawingIcon /></span>
        <h2 className="er-panel__title">Drawing Status</h2>
      </div>
      <DrawingBlock title="General Drawings" block={general} />
      <DrawingBlock title="Detailed Drawings" block={detailed} />
    </section>
  )
}

function IssuesPanel({ issues, active }) {
  const pg = usePaged(issues, 10)
  return (
    <section id="panel-issues" className={`er-panel ${active ? 'er-panel--active' : ''}`}>
      <div className="er-panel__head">
        <span className="er-panel__icon er-panel__icon--red"><IssueIcon /></span>
        <h2 className="er-panel__title">Issues</h2>
        <span className="er-panel__total">Total Issues <strong>{issues.length}</strong></span>
      </div>

      <table className="er-mini">
        <thead>
          <tr><th>Issue ID</th><th>Category</th><th>Description</th><th>Status</th><th>Raised On</th><th>Target Date</th></tr>
        </thead>
        <tbody>
          {pg.slice.map((r) => (
            <tr key={r.id}>
              <td>{r.id}</td>
              <td>{r.category}</td>
              <td>{r.description}</td>
              <td>{r.status}</td>
              <td>{formatDate(r.raisedOn)}</td>
              <td>{formatDate(r.targetDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pager pg={pg} />

      {issues.length === 0 && (
        <div className="er-emptystate">
          <ClipboardIcon size={44} />
          <p>No issues available for this structure.</p>
        </div>
      )}
    </section>
  )
}

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'front', label: 'Front Availability', count: 'front', panel: 'panel-front' },
  { key: 'utility', label: 'Utility Shifting', count: 'utility', panel: 'panel-utility' },
  { key: 'general', label: 'General Drawings', count: 'general', panel: 'panel-drawings' },
  { key: 'detailed', label: 'Detailed Drawings', count: 'detailed', panel: 'panel-drawings' },
  { key: 'issues', label: 'Issues', count: 'issues', panel: 'panel-issues' },
]

function StructureModal({ id, initialTab = 'overview', onClose }) {
  const [state, setState] = useState({ loading: true })
  const tab = initialTab
  const bodyRef = useRef(null)

  useEffect(() => {
    let alive = true
    setState({ loading: true })
    fetchStructure(id)
      .then((res) => alive && setState({ loading: false, res }))
      .catch((e) => alive && setState({ loading: false, error: e.message }))
    return () => { alive = false }
  }, [id])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  useEffect(() => {
    if (state.res && initialTab !== 'overview') {
      const t = TABS.find((x) => x.key === initialTab)
      const el = t?.panel && document.getElementById(t.panel)
      if (el && bodyRef.current) bodyRef.current.scrollTop = Math.max(el.offsetTop - 12, 0)
    }
  }, [state.res, initialTab])

  const s = state.res?.structure
  const detail = state.res?.detail

  return createPortal(
    <div className="er-modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="er-dialog" role="dialog" aria-modal="true" aria-label="Structure details">
        <header className="er-dialog__head">
          <div className="er-dialog__titlewrap">
            <div className="er-dialog__crumb">Exception Report › Structure details</div>
            <div className="er-titlerow">
              <h2 className="er-dialog__title">{s ? `${s.type} – ${s.name}` : 'Loading…'}</h2>
              {detail && (
                <span className="er-badge er-badge--green er-badge--sm">
                  <CheckCircleIcon size={13} /> {detail.status}
                </span>
              )}
              {s && <span className="er-dialog__contract">{s.contract}</span>}
            </div>
          </div>
          <button type="button" className="er-iconbtn" aria-label="Close" onClick={onClose}>
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="er-dialog__body" ref={bodyRef}>
          {state.loading && <p className="er-loading">Loading…</p>}
          {state.error && <p className="er-error">Could not load structure: {state.error}</p>}
          {!state.loading && !state.error && !state.res && <p className="er-error">Structure not found.</p>}
          {detail && (
            <div className="er-panels">
              <FrontPanel data={detail.front} active={tab === 'front'} />
              <UtilityPanel data={detail.utility} active={tab === 'utility'} />
              <DrawingsPanel general={detail.generalDrawings} detailed={detail.detailedDrawings} activeTab={tab} />
              <IssuesPanel issues={detail.issues} active={tab === 'issues'} />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

const INITIAL_FILTERS = {
  type: 'All',
  search: '',
  drawing: 'All',
  front: 'All',
  utility: 'All',
  exception: 'All',
}

export default function ExceptionReportPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { saveRouteTitle } = usePageTitle()
  const [projectName, setProjectName] = useState(() => cachedProjectName(projectId))
  const [data, setData] = useState(() => cachedReport(projectId))
  const [error, setError] = useState(null)
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [sort, setSort] = useState({ key: null, dir: 'asc' })
  const [viewing, setViewing] = useState(null)

  useEffect(() => { try { sessionStorage.setItem('projectId', projectId) } catch {} }, [projectId])

  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(`/Works?project_id=${projectId}`))

  useEffect(() => {
    let live = true
    setData(cachedReport(projectId))
    setError(null)
    setFilters(INITIAL_FILTERS)
    setSort({ key: null, dir: 'asc' })
    setViewing(null)
    fetchReport(projectId)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e.message))
    return () => { live = false }
  }, [projectId])

  useEffect(() => {
    let live = true
    setProjectName(cachedProjectName(projectId))
    fetchProjectName(projectId)
      .then((name) => {
        if (!live || !name) return
        setProjectName(name)
        try { sessionStorage.setItem('projectName', name) } catch {}
      })
      .catch(() => {})
    return () => { live = false }
  }, [projectId])

  useEffect(() => {
    if (projectName) saveRouteTitle(`/exception-report/${projectId}`, `${projectName} - Structure-Wise Exception Report`)
  }, [projectName, projectId])

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }))

  const toggleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))

  const rows = useMemo(() => {
    if (!data) return []
    const q = filters.search.trim().toLowerCase()
    const filtered = data.structures.filter((s) => {
      if (filters.type !== 'All' && s.type !== filters.type) return false
      if (q && !`${s.type} ${s.name}`.toLowerCase().includes(q)) return false
      if (filters.drawing !== 'All' && drawingStatus(s) !== filters.drawing) return false
      if (filters.front !== 'All' && frontStatus(s) !== filters.front) return false
      if (filters.utility !== 'All' && utilityStatus(s) !== filters.utility) return false
      if (filters.exception !== 'All' && s.exception !== filters.exception) return false
      return true
    })
    if (!sort.key) {
      return [...filtered].sort((a, b) => Number(isStarted(b)) - Number(isStarted(a)))
    }
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      const x = sortValue(a, sort.key)
      const y = sortValue(b, sort.key)
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir
      return String(x).localeCompare(String(y), undefined, { numeric: true }) * dir
    })
  }, [data, filters, sort])

  if (error) return <Dashboard><div className="er-page"><p className="er-error">Could not load report: {error}</p></div></Dashboard>
  if (!data) return <Dashboard><div className="er-page"><p className="er-loading">Loading…</p></div></Dashboard>

  const options = {
    types: [...new Set(data.structures.map((s) => s.type))],
    drawing: DRAWING_OPTIONS,
    front: FRONT_OPTIONS,
    utility: UTILITY_OPTIONS,
    exception: EXCEPTION_OPTIONS,
  }

  return (
    <Dashboard>
    <div className="er-page">
      <header className="er-banner">
        <span />
        <h1 className="er-banner__title">
          {projectName ? `${projectName} - Structure-Wise Exception Report` : 'Structure-Wise Exception Report'}
        </h1>
        <button type="button" className="er-banner__back" onClick={goBack}>
          <BackIcon size={14} strokeWidth={2.4} /> Back
        </button>
      </header>

      <KpiCards summary={data.summary ?? {}} />

      <FilterBar
        filters={filters}
        set={setFilter}
        options={options}
        onReset={() => {
          setFilters(INITIAL_FILTERS)
          setSort({ key: null, dir: 'asc' })
        }}
      />

      <ExceptionTable rows={rows} sort={sort} onSort={toggleSort} onView={(id, tab) => setViewing({ id, tab })} />

      {viewing && (
        <StructureModal
          key={viewing.id}
          id={viewing.id}
          initialTab={viewing.tab}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
    </Dashboard>
  )
}