// formationService.js
// Thin wrapper around the 4 endpoints FormationController.java exposes
// (same shapes as the updated view-only serve_swr.py prototype, now served
// by your Spring Boot app):
//   GET /api/p02        -> { source, project, bridges[], formation[], earthwork[],
//                            incomplete[], incompleteCount, sections[] }
//   GET /api/earthwork   -> just the earthwork[] array (flat {kind,fromM,toM,layers,qty,pct})
//   GET /api/bridges     -> [{ id, name, type, cls, ncomp, pct }]
//   GET /api/bridge?s=<structure name> -> { structure, type, cls, project, components[] }
import axios from "axios";
import { API_BASE_URL } from "../../../config";

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Cache-Control": "no-cache" },
  timeout: 115000, // was unset -> a hung request (backend down, bad route, silent CORS
                  // failure) spun forever with no error surfaced, ever. Now it fails
                  // loud after 15s instead of leaving the UI stuck on "Loading...".
});

export async function getFormationData(projectId) {
  const { data } = await client.get("/api/p02", {
    params: projectId ? { project: projectId } : undefined,
  });
  return data; // { source, project, bridges, formation, earthwork }
}

export async function getEarthwork(projectId) {
  const { data } = await client.get("/api/earthwork", {
    params: projectId ? { project: projectId } : undefined,
  });
  return data;
}

export async function getBridgeList() {
  const { data } = await client.get("/api/bridges");
  return Array.isArray(data) ? data : data ? [data] : [];
}

export async function getBridgeDetail(structureName) {
  const { data } = await client.get("/api/bridge", {
    params: { s: structureName },
  });
  return data;
}

// every RFI recorded for a whole bridge (shown in the viewer's "RFIs" table)
export async function getBridgeRfis(structureName) {
  const { data } = await client.get("/api/bridge-rfis", { params: { s: structureName } });
  return Array.isArray(data) ? data : [];
}

// earthwork payments summary (Earthwork & Blanketing: scope/completed per milestone)
export async function getEarthworkPayments(project) {
  const { data } = await client.get("/api/earthwork-payments", { params: project ? { project } : {} });
  return data && Array.isArray(data.rows) ? data : { rows: [] };
}

// stations for a project (name, chainage, %) -> Station Strip Chart row
export async function getStations(project) {
  const { data } = await client.get("/api/stations", { params: project ? { project } : {} });
  return Array.isArray(data) ? data : [];
}

// full nested station data (components/floors/activities) for the 2D station map
export async function getStationDetail(project) {
  const { data } = await client.get("/api/station-detail", { params: project ? { project } : {} });
  return data && Array.isArray(data.stations) ? data : { stations: [] };
}

// right-click INSPECT popup: per-layer detail for one earthwork chainage segment
//   -> [{ layer, component, unit, qty, pct, rfi, inspected }]
export async function getSegmentDetail(from, to, kind, project) {
  const { data } = await client.get("/api/segment", {
    params: project ? { from, to, kind, project } : { from, to, kind },
  });
  return Array.isArray(data) ? data : [];
}

// TRACK WORK strip chart (structure_type='Track Work') -> { project, activities[], fromM, toM, segments{} }
export async function getTrackwork(projectId) {
  const { data } = await client.get("/api/trackwork", {
    params: projectId ? { project: projectId } : undefined,
  });
  return data;
}

// click a track strip -> per-activity detail for one chainage window
// Open an RFI's signed PDF INLINE in a new browser tab, so the heavy PDF load
// never reloads/blocks the current dashboard tab. Used by the bridge, track and
// station RFI tables. Backend: GET /api/rfi-doc?rfiId=<id> (resolves txn_id ->
// signed PDF). If the RFI has no signed PDF yet the new tab shows a 404.
export function openRfiDoc(rfiId) {
  if (!rfiId) return;
  const url = `${API_BASE_URL}/api/rfi-doc?rfiId=${encodeURIComponent(rfiId)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export async function getTrackSegment(from, to, project) {
  const { data } = await client.get("/api/track_segment", {
    params: project ? { from, to, project } : { from, to },
  });
  return Array.isArray(data) ? data : [];
}