import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowLeft as ArrowLeftIcon,
  ChevronDown as ChevronDownIcon,
  Download as DownloadIcon,
  FileSpreadsheet as FileSpreadsheetIcon,
  FileText as FileTextIcon,
} from 'lucide-react'
import Dashboard from '../Dashboard/Dashboard'
import { usePageTitle } from '../../context/PageTitleContext'
import { API_BASE_URL } from '../../config'
import './planned-vs-actual.css'

// Planned vs Actual for one project: for every structure, the planned and the actual quantity month by month.
// Balance Qty, Cum Balance and 3 Month Avg Productivity are worked out here from those two rows.
//
// The title (project name) comes from the backend: GET /execution/project-info?projectId=P01 -> { projectName }
// The table is still MOCK DATA: everything between "MOCK DATA" and "END OF MOCK DATA" is replaced later.
// loadData(projectId) must then return
//   { months: ['2025-11', '2025-12', ...],
//     structures: [{ type, structure, planned: [number|null, ...], actual: [number|null, ...] }] }
// planned and actual have one entry per month (null = nothing to show for that month).


/* ==================== MOCK DATA ==================== */

const N_MONTHS = 30 // Nov 25 ... Apr 28
const CUR_MOCK = 12 // actual quantities exist up to Nov 26

const earthPlan = (n, base) => Array.from({ length: n }, (_, i) => Math.round(base + ((i * 37) % 9) * 900))

// type, structure, first month with a plan, plan per month, actual per month (from the same first month)
const MOCK_SRC = [
  ['Blanketing', 'CH 25400 to CH 34000', 8, [1693, 8748, 8465, 8748, 6208], [0, 0, 0, 0, 0]],
  ['Blanketing', 'CH 34000 to CH 55800', 20, [18768, 22378, 21656, 22377, 1444], []],
  ['Blanketing', 'CH 55800 to CH 66400', 22, [12000, 15500, 14200, 9800], []],
  ['Earthwork', 'CH 25400 to CH 34000', 2, earthPlan(18, 52000), [31000, 38500, 41200, 46800, 50400, 49100, 55200, 58900, 61500, 63200, 64800]],
  ['Earthwork', 'CH 34000 to CH 55800', 4, earthPlan(20, 61000), [22000, 30100, 36800, 41900, 47300, 52600, 55800, 60400, 62100]],
  ['Major Bridge', 'MJB 28A CH 26659 (PSC Slab)', 9, [20, 30, 30, 20], [5, 0, 0, 0]],
  ['Major Bridge', 'MJB 35 CH 29520 (PSC Slab)', 10, [25, 30, 25, 20], [10, 8, 0]],
  ['Major Bridge', 'MJB 33 CH 29123 (PSC Slab)', 11, [30, 30, 25, 15], [8, 0]],
]

// stands in for the planned vs actual endpoint (to be added in the backend later) (same answer shape)
async function loadData() {
  await new Promise((r) => setTimeout(r, 250))
  const months = Array.from({ length: N_MONTHS }, (_, i) => {
    const d = new Date(2025, 10 + i, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
  const structures = MOCK_SRC.map(([type, structure, start, plan, act]) => ({
    type,
    structure,
    planned: months.map((_, m) => (m >= start && m < start + plan.length ? plan[m - start] : null)),
    actual: months.map((_, m) => (m >= start && m <= CUR_MOCK ? (act[m - start] ?? 0) : null)),
  }))
  return { months, structures }
}

/* ==================== END OF MOCK DATA ==================== */

// the title: only this part comes from the backend. If it cannot be loaded the page still works, with a plain title.
async function loadTitle(projectId) {
  try {
    const { data } = await axios.get(`${API_BASE_URL}/execution/project-info`, { params: { projectId }, withCredentials: true })
    return data?.projectName || sessionStorage.getItem('projectName') || ''
  } catch {
    return sessionStorage.getItem('projectName') || ''
  }
}

// project id: last part of the address (/planned-vs-actual/P01), else the one saved by the Works page
function resolveProjectId(pathname) {
  const last = pathname.split('/').filter(Boolean).pop()
  const id = last && last !== 'planned-vs-actual' ? last : sessionStorage.getItem('projectId')
  if (id) sessionStorage.setItem('projectId', id)
  return id
}

/* ==================== HELPERS ==================== */

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monthLabel = (ym) => `${MON[Number(ym.slice(5, 7)) - 1]} ${ym.slice(2, 4)}`
const fmt = (v) => (v === null || v === undefined ? '' : Math.round(v).toLocaleString('en-IN'))
const PARAMS = ['Actual Qty', 'Planned Qty', 'Balance Qty', 'Cum Balance', '3 Month Avg Productivity']
const flip = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

// the five rows of one structure, each as an array with one value per month
function seriesOf(s) {
  const n = s.planned.length
  const balance = []
  const cum = []
  const avg = []
  let run = 0
  for (let m = 0; m < n; m++) {
    const p = s.planned[m]
    const a = s.actual[m]
    const b = p === null ? null : p - (a || 0)
    balance.push(b)
    run += b || 0
    cum.push(run)
    if (a === null) avg.push(null)
    else {
      let sum = 0
      let cnt = 0
      for (let k = Math.max(0, m - 2); k <= m; k++) {
        if (s.actual[k] !== null) { sum += s.actual[k]; cnt += 1 }
      }
      avg.push(cnt ? sum / cnt : 0)
    }
  }
  return [s.actual, s.planned, balance, cum, avg]
}

// the rows on screen as a flat table: a header and one line per structure and parameter
function tableOf(months, shown) {
  const head = ['Structure Type', 'Structure', 'Parameter', ...months.map(monthLabel)]
  const body = []
  shown.forEach((s) => {
    seriesOf(s).forEach((arr, i) => {
      body.push([s.type, s.structure, PARAMS[i], ...arr.map((v) => (v === null ? null : Math.round(v)))])
    })
  })
  return { head, body }
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// Excel (.xlsx). The libraries are loaded only when somebody exports, so the page itself stays light.
async function exportExcel(months, shown, title) {
  const { default: ExcelJS } = await import('exceljs')
  const { head, body } = tableOf(months, shown)
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Planned vs Actual', { views: [{ state: 'frozen', xSplit: 3, ySplit: 3 }] })
  ws.addRow([title || 'Planned vs Actual']).font = { bold: true, size: 13, color: { argb: 'FF0F2D5E' } }
  ws.addRow([])
  const h = ws.addRow(head)
  h.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2D5E' } }
    c.alignment = { horizontal: 'center', vertical: 'middle' }
  })
  body.forEach((r) => {
    const row = ws.addRow(r)
    row.eachCell({ includeEmpty: true }, (c, col) => { if (col > 3) c.numFmt = '#,##0' })
  })
  ws.getColumn(1).width = 18
  ws.getColumn(2).width = 32
  ws.getColumn(3).width = 28
  for (let c = 4; c <= head.length; c++) ws.getColumn(c).width = 11
  const buf = await wb.xlsx.writeBuffer()
  saveBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'planned-vs-actual.xlsx')
}

// PDF: A3 landscape; when the months do not fit, the next pages repeat the first three columns
async function exportPdf(months, shown, title) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const { head, body } = tableOf(months, shown)
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a3' })
  doc.setFontSize(13)
  doc.setTextColor(15, 45, 94)
  doc.text(title || 'Planned vs Actual', 28, 30)
  autoTable(doc, {
    head: [head],
    body: body.map((r) => r.map((v, i) => (i < 3 ? v : fmt(v)))),
    startY: 42,
    styles: { fontSize: 7.5, cellPadding: 3, textColor: [15, 45, 94] },
    headStyles: { fillColor: [15, 45, 94], textColor: 255, halign: 'center' },
    columnStyles: { 0: { cellWidth: 70, fontStyle: 'bold' }, 1: { cellWidth: 100 }, 2: { cellWidth: 80 } },
    didParseCell: (d) => { if (d.section === 'body' && d.column.index > 2) d.cell.styles.halign = 'right' },
    horizontalPageBreak: true,
    horizontalPageBreakRepeat: [0, 1, 2],
  })
  doc.save('planned-vs-actual.pdf')
}

/* ==================== PARTS ==================== */

// a tick-list dropdown. `off` = the values that are NOT ticked, so "everything" is an empty list.
function MultiSelect({ label, options, off, onChange, open, onToggle, width }) {
  const [q, setQ] = useState('')
  const allOn = options.every((o) => !off.includes(o.value))
  const ticked = options.filter((o) => !off.includes(o.value))
  const text = allOn ? '(All)' : ticked.length === 0 ? 'None' : ticked.length === 1 ? ticked[0].label : `${ticked.length} selected`
  const list = options.filter((o) => `${o.label} ${o.sub || ''}`.toLowerCase().includes(q.toLowerCase()))
  const toggleAll = () => {
    const values = options.map((o) => o.value)
    onChange(allOn ? [...new Set([...off, ...values])] : off.filter((v) => !values.includes(v)))
  }
  return (
    <div className="pv-filter" style={{ flexBasis: width }}>
      <div className="pv-filter__l">{label}</div>
      <button
        type="button"
        className={`pv-fbtn${open ? ' is-on' : ''}`}
        aria-expanded={open}
        onClick={() => { setQ(''); onToggle() }}
      >
        <span>{text}</span>
        <ChevronDownIcon size={14} strokeWidth={2.6} aria-hidden="true" />
      </button>
      {open && (
        <div className="pv-pop">
          <div className="pv-pop__s">
            <input className="pv-search" type="text" placeholder={`Search ${label.toLowerCase()}`} aria-label={`Search ${label.toLowerCase()}`} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="pv-pop__list">
            <label className="pv-opt pv-opt--all"><input type="checkbox" checked={allOn} onChange={toggleAll} />(All)</label>
            {list.map((o) => (
              <label key={o.value} className="pv-opt">
                <input type="checkbox" checked={!off.includes(o.value)} onChange={() => onChange(flip(off, o.value))} />
                <span>{o.label}{o.sub && <span className="pv-opt__sub">{o.sub}</span>}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ==================== PAGE ==================== */

export default function PlannedVsActual() {
  const navigate = useNavigate()
  const location = useLocation()
  const projectId = resolveProjectId(location.pathname)
  const { saveRouteTitle } = usePageTitle()

  const [data, setData] = useState(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState(null)
  const [openMenu, setOpenMenu] = useState(null) // 'type' | 'struct' | 'export' | null
  const [exporting, setExporting] = useState(false)
  const [typeOff, setTypeOff] = useState([]) // Structure Types that are not ticked
  const [structOff, setStructOff] = useState([]) // structures (type|name) that are not ticked

  useEffect(() => {
    if (!projectId) return undefined
    let live = true
    loadTitle(projectId).then((t) => live && setTitle(t))
    return () => { live = false }
  }, [projectId])

  // project name in the top bar, saved per route like the Execution Overview page
  useEffect(() => {
    saveRouteTitle(location.pathname, title ? `Planned Vs Actual - ${title}` : 'Planned Vs Actual')
  }, [title, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!projectId) return undefined
    let live = true
    window.scrollTo(0, 0)
    setError(null)
    loadData(projectId)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e.response?.data?.error || e.message || 'Request failed'))
    return () => { live = false }
  }, [projectId])

  // Escape closes an open list
  useEffect(() => {
    if (!openMenu) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpenMenu(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openMenu])

  const months = data?.months ?? []
  const structures = data?.structures ?? []
  const keyOf = (s) => `${s.type}|${s.structure}`

  const types = useMemo(() => [...new Set(structures.map((s) => s.type))], [structures])
  const avail = useMemo(() => structures.filter((s) => !typeOff.includes(s.type)), [structures, typeOff])
  const shown = useMemo(() => avail.filter((s) => !structOff.includes(keyOf(s))), [avail, structOff])

  const now = new Date()
  const curIdx = months.indexOf(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

  // year bands over the month names
  const years = useMemo(() => {
    const out = []
    months.forEach((ym) => {
      const y = ym.slice(0, 4)
      const last = out[out.length - 1]
      if (last && last.year === y) last.n += 1
      else out.push({ year: y, n: 1 })
    })
    return out
  }, [months])

  const fullTitle = title ? `${title} - Planned vs Actual` : 'Planned vs Actual'
  const doExport = async (kind) => {
    setOpenMenu(null)
    setExporting(true)
    try {
      if (kind === 'xlsx') await exportExcel(months, shown, fullTitle)
      else await exportPdf(months, shown, fullTitle)
    } catch (e) {
      window.alert(`Could not export: ${e.message || e}`)
    } finally {
      setExporting(false)
    }
  }

  const filtered = typeOff.length > 0 || structOff.length > 0
  const gridStyle = { gridTemplateColumns: `150px 200px 190px repeat(${months.length}, 92px)` }
  const tableWidth = 540 + months.length * 92

  let body
  if (!projectId) {
    body = <div className="pv-page"><p className="pv-error">No project selected. Open this page from the Works page.</p></div>
  } else if (error) {
    body = <div className="pv-page"><p className="pv-error">Could not load planned vs actual: {error}</p></div>
  } else if (!data) {
    body = <div className="pv-page"><p className="pv-note">Loading planned vs actual...</p></div>
  } else {
    body = (
      <div className="pv-page">
        {openMenu && <button type="button" className="pv-shield" aria-label="Close the list" onClick={() => setOpenMenu(null)} />}

        <div className="pv-head">
          <h1>{fullTitle}</h1>
          <div className="pv-head__r">
            <button type="button" className="pv-up" onClick={() => navigate(`/Works?project_id=${projectId}`)}>
              <ArrowLeftIcon size={14} strokeWidth={2.6} aria-hidden="true" />
              Back
            </button>
            <div className="pv-exwrap">
              <button
                type="button"
                className="pv-ex"
                aria-haspopup="menu"
                aria-expanded={openMenu === 'export'}
                disabled={exporting}
                onClick={() => setOpenMenu(openMenu === 'export' ? null : 'export')}
              >
                <DownloadIcon size={15} strokeWidth={2.4} aria-hidden="true" />
                {exporting ? 'Exporting...' : 'Export'}
                <ChevronDownIcon size={14} strokeWidth={2.6} aria-hidden="true" />
              </button>
              {openMenu === 'export' && (
                <div className="pv-exmenu" role="menu">
                  <button type="button" role="menuitem" onClick={() => doExport('xlsx')}>
                    <FileSpreadsheetIcon size={16} aria-hidden="true" />Excel (.xlsx)
                  </button>
                  <button type="button" role="menuitem" onClick={() => doExport('pdf')}>
                    <FileTextIcon size={16} aria-hidden="true" />PDF (.pdf)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="pv-filters">
          <MultiSelect
            label="Structure Type"
            width={260}
            options={types.map((t) => ({ value: t, label: t }))}
            off={typeOff}
            onChange={setTypeOff}
            open={openMenu === 'type'}
            onToggle={() => setOpenMenu(openMenu === 'type' ? null : 'type')}
          />
          {/* the Structure list follows the Structure Types that are ticked */}
          <MultiSelect
            label="Structure"
            width={320}
            options={avail.map((s) => ({ value: keyOf(s), label: s.structure, sub: s.type }))}
            off={structOff}
            onChange={setStructOff}
            open={openMenu === 'struct'}
            onToggle={() => setOpenMenu(openMenu === 'struct' ? null : 'struct')}
          />
          {filtered && (
            <button type="button" className="pv-reset" onClick={() => { setTypeOff([]); setStructOff([]); setOpenMenu(null) }}>
              Clear filters
            </button>
          )}
        </div>

        <section className="pv-card">
          <div className="pv-scroll">
            <div className="pv-table" role="table" aria-label="Planned vs actual by month" style={{ width: tableWidth }}>
              <div className="pv-g pv-h1" role="row" style={gridStyle}>
                <div className="pv-hs pv-hs--blank" style={{ left: 0 }} />
                {years.map((y) => (
                  <div key={y.year} role="columnheader" className="pv-year" style={{ gridColumn: `span ${y.n}` }}>{y.year}</div>
                ))}
              </div>
              <div className="pv-g pv-h2" role="row" style={gridStyle}>
                <div role="columnheader" className="pv-hs" style={{ left: 0 }}>Structure Type</div>
                <div role="columnheader" className="pv-hs" style={{ left: 150 }}>Structure</div>
                <div role="columnheader" className="pv-hs pv-hs--edge" style={{ left: 350 }}>Parameter</div>
                {months.map((ym, i) => (
                  <div key={ym} role="columnheader" className={`pv-month${i === curIdx ? ' is-cur' : ''}`}>{monthLabel(ym)}</div>
                ))}
              </div>

              {shown.map((s, si) => {
                const firstOfType = si === 0 || shown[si - 1].type !== s.type
                return seriesOf(s).map((arr, pi) => {
                  const top = pi === 0 ? (firstOfType ? 'is-type' : 'is-struct') : ''
                  return (
                    <div key={`${keyOf(s)}-${pi}`} className="pv-g pv-row" role="row" style={gridStyle}>
                      <div role="cell" className={`pv-s pv-l pv-l--type ${top}`} style={{ left: 0 }}>{pi === 0 && firstOfType ? s.type : ''}</div>
                      <div role="cell" className={`pv-s pv-l pv-l--struct ${top}`} style={{ left: 150 }}>{pi === 0 ? s.structure : ''}</div>
                      <div role="cell" className={`pv-s pv-l pv-l--param ${pi === 3 ? 'is-b' : ''} ${top}`} style={{ left: 350 }}>{PARAMS[pi]}</div>
                      {arr.map((v, m) => {
                        const late = pi === 2 && v > 0 && m <= curIdx
                        return (
                          <div
                            key={m}
                            role="cell"
                            className={`pv-c pv-p${pi}${m === curIdx ? ' is-cur' : ''}${late ? ' is-late' : ''} ${top}`}
                          >
                            {fmt(v)}
                          </div>
                        )
                      })}
                    </div>
                  )
                })
              })}

              {shown.length === 0 && <p className="pv-empty">Nothing selected. Pick at least one Structure Type and Structure.</p>}
            </div>
          </div>
        </section>
      </div>
    )
  }

  return <Dashboard>{body}</Dashboard>
}