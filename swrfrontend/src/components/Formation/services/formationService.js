// formationService.js
// Thin wrapper around the 4 endpoints FormationController.java exposes
// (same shapes as the old serve_swr.py prototype, now served by your
// Spring Boot app):
//   GET /api/p02        -> { source, project, bridges[], formation[], earthwork[] }
//   GET /api/earthwork   -> just the earthwork[] array
//   GET /api/bridges     -> [{ id, name, type, cls, ncomp, pct }]
//   GET /api/bridge?s=<structure name> -> { structure, type, cls, project, components[] }
import axios from "axios";
import { API_BASE_URL } from "../../../config";

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Cache-Control": "no-cache" },
});

export async function getFormationData() {
  const { data } = await client.get("/api/p02");
  return data; // { source, project, bridges, formation, earthwork }
}

export async function getEarthwork() {
  const { data } = await client.get("/api/earthwork");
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
