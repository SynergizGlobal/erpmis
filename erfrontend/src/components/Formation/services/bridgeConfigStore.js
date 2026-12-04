// bridgeConfigStore.js
// The original app hands a built bridge3d "config" object between pages via
// sessionStorage (formation.html -> bridge-generator-fbx.html, etc). That
// mechanism works identically inside a React SPA, so it's kept as-is rather
// than invented as React Router state (route state is lost on refresh;
// sessionStorage isn't, which matches the original behaviour).
const KEYS = {
  selection: "bridge3d:selection",
  config: "bridge3d:config",
  progress: "bridge3d:progress",
  progressRows: "bridge3d:progressRows",
  returnTo: "bridge3d:return",
  info: "bridge3d:info",
};

function safeParse(raw) {
  try {
    return JSON.parse(raw || "null");
  } catch {
    return null;
  }
}

export function setBridgeSelection({ sel, cfg, progress, progressRows, returnTo, info }) {
  if (info) sessionStorage.setItem(KEYS.info, JSON.stringify(info));
  else sessionStorage.removeItem(KEYS.info);
  if (sel) sessionStorage.setItem(KEYS.selection, JSON.stringify(sel));
  if (cfg) sessionStorage.setItem(KEYS.config, JSON.stringify(cfg));
  if (progress && Object.keys(progress).length) {
    sessionStorage.setItem(KEYS.progress, JSON.stringify(progress));
  } else {
    sessionStorage.removeItem(KEYS.progress);
  }
  if (progressRows && progressRows.length) {
    sessionStorage.setItem(KEYS.progressRows, JSON.stringify(progressRows));
  } else {
    sessionStorage.removeItem(KEYS.progressRows);
  }
  if (returnTo) sessionStorage.setItem(KEYS.returnTo, returnTo);
}

export function getBridgeConfig() {
  return safeParse(sessionStorage.getItem(KEYS.config));
}

export function getBridgeSelection() {
  return safeParse(sessionStorage.getItem(KEYS.selection));
}

export function getBridgeInfo() {
  return safeParse(sessionStorage.getItem(KEYS.info));
}

export function getBridgeProgress() {
  const p = safeParse(sessionStorage.getItem(KEYS.progress));
  return p && Object.keys(p).length ? p : null;
}

export function getBridgeProgressRows() {
  const r = safeParse(sessionStorage.getItem(KEYS.progressRows));
  return Array.isArray(r) && r.length ? r : null;
}

export function getReturnPath(fallback = "/swrpmis/formation") {
  return sessionStorage.getItem(KEYS.returnTo) || fallback;
}
