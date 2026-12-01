// rfiContextStore.js
// Same handoff mechanism as bridgeConfigStore.js: sessionStorage, not React
// Router state, so it survives a full navigation/refresh. Written by the
// right-click "Create Work RFI" menu in BridgeViewer.jsx, read by the
// /swrpmis/rfi/work page on mount to pre-select its dropdowns.
const KEY = "rfi:context";

export function setRfiContext(ctx) {
  sessionStorage.setItem(KEY, JSON.stringify(ctx || {}));
}

export function getRfiContext() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}

export function clearRfiContext() {
  sessionStorage.removeItem(KEY);
}
