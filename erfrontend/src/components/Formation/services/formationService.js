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
  timeout: 150000, // was unset -> a hung request (backend down, bad route, silent CORS
                  // failure) spun forever with no error surfaced, ever. Now it fails
                  // loud after 15s instead of leaving the UI stuck on "Loading...".
});

export async function getFormationData(projectId, force) {
  const { data } = await client.get("/api/p02", {
    // normal loads hit the backend's in-memory cache (instant); force=true (⟳ Reload) re-queries the live DB
    params: {
      ...(projectId ? { project: projectId } : {}),
      ...(force ? { refresh: true } : {}),
    },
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

// right-click INSPECT popup: per-layer detail for one earthwork chainage segment
//   -> [{ layer, component, unit, qty, pct, rfi, inspected }]
export async function getSegmentDetail(from, to, kind) {
  const { data } = await client.get("/api/segment", { params: { from, to, kind } });
  return Array.isArray(data) ? data : [];
}
