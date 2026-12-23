import axios from 'axios'

// Base address of the exception-report backend.
// Create React App: set REACT_APP_EXCEPTION_API in .env (for example http://localhost:8081).
// Left empty, calls go to the same server as the page (use the project's shared axios instance in that case).
let BASE = ''
try { BASE = process.env.REACT_APP_API_URL || '' } catch { BASE = '' }

// The report is always for one project (for example P01), taken from the page address.

const keyFor = (projectId) => `exception-report-cache:${projectId}`

// Last report seen in this browser for this project, so the page can paint immediately while fresh data loads.
export function cachedReport(projectId) {
  try { return JSON.parse(localStorage.getItem(keyFor(projectId))) } catch { return null }
}

export async function fetchReport(projectId) {
  const { data } = await axios.get(`${BASE}/api/exception-report`, { params: { projectId } })
  try { localStorage.setItem(keyFor(projectId), JSON.stringify(data)) } catch { /* storage full or blocked */ }
  return data
}

const detailCache = new Map()

export async function fetchStructure(id) {
  try {
    let data = detailCache.get(id)
    if (!data) {
      data = (await axios.get(`${BASE}/api/exception-report/structures/${id}`)).data
      detailCache.set(id, data)
    }
    return { structure: { type: data.type, name: data.name, contract: data.contract }, detail: data }
  } catch (e) {
    if (e.response && e.response.status === 404) return null
    throw e
  }
}
