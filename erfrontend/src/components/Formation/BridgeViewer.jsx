import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { loadLibrary, buildBridge, makeMaterials, ROLES } from "./lib/bridge-parts";
import { buildRealisticBridge } from "./lib/bridge-real";
import { buildConfig } from "./lib/bridge3d/adapter";
import {
  getBridgeConfig,
  getBridgeProgress,
  getBridgeProgressRows,
  getBridgeSelection,
  getBridgeInfo,
  getReturnPath,
  setBridgeSelection,
} from "./services/bridgeConfigStore";
import { useFormation } from "./hooks/useFormation";
import { miniFor } from "./utils/formationRender";
import { setRfiContext } from "./services/rfiContextStore";
import "./styles/bridge-viewer.css";
import { getBridgeRfis, openRfiDoc } from "./services/formationService";
const SHAPES_BASE = process.env.PUBLIC_URL ? `${process.env.PUBLIC_URL}/shapes/` : "/shapes/";
const SHAPES_MANIFEST = process.env.PUBLIC_URL ? `${process.env.PUBLIC_URL}/shapes/manifest.json` : "/shapes/manifest.json";

const STC = { completed: 0x1b5e20, almost: 0x558b2f, inprogress: 0xb5651d, notstarted: 0x5f6368 };
const STL = { completed: "Completed (100%)", almost: "Almost (90\u201399%)", inprogress: "In progress", notstarted: "Not started" };
const hex6 = (n) => "#" + (n == null ? 0x5f6368 : n).toString(16).padStart(6, "0");

const ROLE2ELEM = {
  abutment: ["Abutment", "Abutment/Pier"], pier_cap: ["Pier Cap", "Abutment Cap", "Abutment/Pier Cap"], pier_lift: ["Pier", "Abutment/Pier"],
  footing: ["Open Foundation", "Raft", "Foundation", "Excavation & Levelling", "PCC Work"], pile: ["Pile Foundation", "Pile"], pile_cap: ["Pile Cap"],
  well: ["Well Foundation"], bearing: ["Bearing/Pedestal"], composite_girder: ["Composite Girder"],
  steel_girder: ["Steel Girder"], psc_girder: ["PSC Girder", "PSC Slab Casting", "PSC Slab Launching"], box_girder: ["Box Girder"],
  psc_slab: ["PSC Slab", "PSC Slab Casting", "PSC Slab Launching"], rcc_slab: ["RCC Slab"], owg: ["OWG", "Open Web Girder", "OWG Girder", "OWG Gider"], deck_slab: ["Deck Slab", "Deck", "Wearing Coat"],
  diaphragm: ["Diaphragm"], parapet: ["Painting", "Parapet", "Finishes", "Misc. Works", "Slope Protection, Pitching, RE Wall etc."],
  return_wall: ["Return Wall", "Return Wall 1", "Return Wall 2", "Retaining Wall-1", "Retaining Wall-2", "Return wall", "Return/Wing Wall"],
  wing_wall: ["Wing/Dirt Wall", "Wing Wall", "Wing Wall 1", "Wing Wall 2", "Dirt Wall"],
  approach_slab: ["Approach Slab", "Approach Road"], track: ["Track"],
  rcc_box: ["Raft", "Deck", "Top Slab", "Wall 1"], rcc_twin_box: ["Raft", "Wall 1", "Wall 2"], box_slab: ["Deck", "Top Slab"],
  // bottom-most layer (box_foundation, built first) shows PCC/levelling progress; the raft/foundation layer above it (box_bottom) shows Foundation progress
  box_foundation: ["Levelling & PCC Work", "PCC Work", "PCC", "Excavation & Levelling", "Levelling"], box_bottom: ["Open Foundation", "Foundation", "Raft", "Bottom Slab", "Bottom Haunch"],
  box_side_wall: ["Side Wall 1", "Side Wall 2", "Side Wall", "Wall 1", "Wall 2", "Haunch & Side Walls"], box_mid_wall: ["Middle Wall", "Middle wall", "Wall 2"],
  box_bottom_haunch: ["Bottom Haunch", "Haunch & Side Walls"], box_top_haunch: ["Top Haunch", "Haunch & Side Walls"], box_top_slab: ["Top Slab", "Deck"],
  box_return_wall: ["Return Wall", "Return Wall 1", "Return Wall 2", "Retaining Wall-1", "Retaining Wall-2", "Return wall", "Return/Wing Wall"],
  box_wing_wall: ["Wing Wall 1", "Wing Wall 2", "Wing Wall"],
};
const BUILD_RANK = {
  pile: 0, well: 0, pile_cap: 1, footing: 1, rcc_box: 2, rcc_twin_box: 2, abutment: 2, pier_lift: 2,
  return_wall: 3, pier_cap: 3, bearing: 4, psc_slab: 5, rcc_slab: 5, psc_girder: 5, steel_girder: 5,
  composite_girder: 5, box_girder: 5, owg: 5, box_slab: 5, hume_pipe: 5, deck_slab: 6, diaphragm: 6,
  parapet: 7, track: 8, box_foundation: 0, box_bottom: 1, box_bottom_haunch: 2, box_side_wall: 2, box_mid_wall: 2,
  box_top_haunch: 4, box_top_slab: 5, box_return_wall: 7,
  wing_wall: 3, approach_slab: 6, box_wing_wall: 7,
};
function ciGet(map, key) {
  if (!map || key == null) return undefined;
  if (key in map) return map[key];
  const l = String(key).toLowerCase();
  for (const k in map) if (k.toLowerCase() === l) return map[k];
  return undefined;
}
const statusFromPct = (p) =>
  p == null ? null : p >= 0.999 ? "completed" : p >= 0.9 ? "almost" : p > 0 ? "inprogress" : "notstarted";

function BridgeViewerCore({ onBack }) {
  const canvasRef = useRef(null);
  const hudRef = useRef(null);
  const titleRef = useRef(null);
  const subRef = useRef(null);
  const libRef = useRef(null);
  const legendRef = useRef(null);
  const proglegendRef = useRef(null);
  const partsbarRef = useRef(null);
  const inspRef = useRef(null);
  const ctxRef = useRef(null);
  const timelineRef = useRef(null);
  const tlRef = useRef(null);
  const tlpctRef = useRef(null);
  const tlnoteRef = useRef(null);

  const [loadState, setLoadState] = useState({ status: "loading", message: "Loading model\u2026" });
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [libInfo, setLibInfo] = useState(null);
  const [spinOn, setSpinOn] = useState(true);
  const [rfiPanel, setRfiPanel] = useState(null);
  const [wireOn, setWireOn] = useState(false);
  const [progOn, setProgOn] = useState(false);
  const [groundMode, setGroundMode] = useState("xray");
  const returnTo = useRef(getReturnPath("/erpmis/bridges"));
  const controlsApi = useRef({});
  const navigate = useNavigate();

  useEffect(() => {
    let disposed = false;
    let animId = null;
    const cleanupFns = [];
    const labelEls = []; 
    const renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#aec4dc");
    scene.fog = new THREE.Fog("#aec4dc", 220, 520);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 2200);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49;

    scene.add(new THREE.HemisphereLight(0xdcebff, 0x6b7160, 0.55));
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const sun = new THREE.DirectionalLight(0xfff3e0, 2.1);
    sun.position.set(72, 104, 48);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const ss = sun.shadow.camera;
    ss.near = 1; ss.far = 520; ss.left = -150; ss.right = 150; ss.top = 100; ss.bottom = -54;
    sun.shadow.bias = -0.0003;
    scene.add(sun);

    const groundMat = new THREE.MeshStandardMaterial({ color: 0x9c8a6a, roughness: 1, transparent: true, opacity: 0.3, depthWrite: false });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1000), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    const gridHelper = new THREE.GridHelper(400, 40, 0x6b6049, 0x6b6049);
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.25;
    scene.add(gridHelper);

    function applyGround(mode) {
      if (mode === "off") {
        ground.visible = false;
        gridHelper.visible = true;
      } else {
        ground.visible = true;
        gridHelper.visible = true;
        groundMat.transparent = mode === "xray";
        groundMat.opacity = mode === "xray" ? 0.3 : 1;
        groundMat.depthWrite = mode !== "xray";
        groundMat.needsUpdate = true;
      }
    }
    applyGround(groundMode);

    let config = getBridgeConfig();
    const bridgeSel = getBridgeSelection();
    if (!config) {
      config = buildConfig({ type: "PSC Girder", spans: 5, pilesPerAbutment: 8, lifts: 3, girders: 5, statusMode: "completed" });
      const sp = config.spans || [];
      if (sp.length >= 5) { sp[2].memberKind = "owg"; sp[1].memberKind = "twinBoxGirder"; }
      else if (sp.length) { sp[Math.floor(sp.length / 2)].memberKind = "owg"; }
    }
    const M = makeMaterials();
    const REALPROG = getBridgeProgress();
    const REALROWS = getBridgeProgressRows();
    const EC = {};
    const spanComps = [];
    if (REALROWS) {
      REALROWS.forEach((r) => { (EC[r.el] || (EC[r.el] = {}))[r.comp] = r.pct; });
      const so = (lbl) => { if (lbl === "A1") return -1; if (lbl === "A2") return 1e9; const m = /^P(\d+)$/.exec(lbl); return m ? +m[1] : 500; };
      spanComps.push(...[...new Set(REALROWS.filter((r) => /-/.test(r.comp)).map((r) => r.comp))].sort((a, b) => so(a.split("-")[0]) - so(b.split("-")[0])));
    }
    function pctForPart(u) {
      const cands = (ROLE2ELEM[u.role] || []).slice();
      if (u.group) {
        const gm = /^S(\d+)$/.exec(u.group);
        const gEl = gm ? spanComps[+gm[1] - 1] : u.group; 
        if (gEl) cands.unshift(gEl);
      }
      if (REALROWS && u.group) {
        let comp = u.group;
        const sm = /^S(\d+)$/.exec(u.group);
        if (sm) comp = spanComps[+sm[1] - 1];
        if (comp) for (const name of cands) { const e = ciGet(EC, name); if (e) { const v = ciGet(e, comp); if (v !== undefined) return v; } }
      }
      if (!REALPROG) return null;
      for (const name of cands) { const v = ciGet(REALPROG, name); if (v !== undefined) return v; }
      const hay = ((u.kind || "") + " " + (u.label || "") + " " + (u.role || "")).toLowerCase();
      for (const k of Object.keys(REALPROG)) if (hay.includes(k.toLowerCase())) return REALPROG[k];
      return null;
    }

    let root = null, parts = [], partObjsAll = [], partObjs = [], ordered = [], supEls = [];

    (async () => {
      try {
        let lib = {};
        ROLES.forEach((r) => (lib[r] = { ok: false }));
        try {
          const manifest = await (await fetch(SHAPES_MANIFEST)).json();
          lib = await loadLibrary(manifest, SHAPES_BASE);
        } catch (e) { /* fall back to placeholder shapes, same as the original */ }

        let group, bounds, status = {};
        try {
          ({ group, bounds, status, parts } = buildBridge(config, lib, M));
        } catch (e) {
          console.error(e);
          ({ group, bounds } = buildRealisticBridge(config, M));
          status = {};
          ROLES.forEach((r) => (status[r] = false));
        }
        if (disposed) return;
        scene.add(group);
        root = group;

        const len = bounds.len || 60, h = bounds.height || 16;
        controls.target.set(0, h * 0.4, 0);
        camera.position.set(len * 0.55, h * 1.4 + 14, len * 0.62 + 24);
        controls.update();

        const showInfo = true;   // always show the HUD so the structure name/title appears top-left
        setShowInfoPanel(showInfo);
        if (showInfo) {
          const counts = {};
          parts.forEach((p) => (counts[p.role] = (counts[p.role] || 0) + 1));
          const bInfo = getBridgeInfo();   // the clicked structure's name/type/class from the strip chart
          const typeLine = (config.meta.type || "Bridge") + (config.meta.code ? " \u00b7 " + config.meta.code : "");
          setLibInfo({
            title: bInfo && bInfo.name ? bInfo.name : typeLine,   // show the STRUCTURE NAME as the 3D title
            sub: bInfo && (bInfo.type || bInfo.cls)
              ? [bInfo.type, bInfo.cls].filter(Boolean).join(" \u00b7 ") + ` \u00b7 ${parts.length} parts`
              : `${parts.length} parts`,
            counts,
          });
        }

        const seen = new Set();
        group.traverse((o) => {
          if (o.userData && o.userData.role === "pier_cap" && !seen.has(o.userData.group)) {
            seen.add(o.userData.group);
            const el = document.createElement("div");
            el.className = "lbl3d";
            el.textContent = o.userData.group;
            document.body.appendChild(el);
            labelEls.push(el);
            supEls.push({ el, obj: o });
          }
        });

        partObjsAll = [];
        group.traverse((o) => { if (o.userData && o.userData.part) partObjsAll.push(o); });
        const gb = new THREE.Box3().setFromObject(group);
        const xmin = gb.min.x, xspan = gb.max.x - gb.min.x || 1, _pw = new THREE.Vector3();
        partObjsAll.forEach((o) => {
          if (o.userData.pct != null) return;
          const p = pctForPart(o.userData);
          if (p != null) { o.userData.pct = p; o.userData.status = statusFromPct(p); }
          else if (REALPROG && !/^box_/.test(o.userData.role || "")) { o.userData.__omit = true; o.visible = false; } 
          else if (REALPROG) { o.userData.status = o.userData.status || "notstarted"; } 
          else if (!o.userData.status) {
            o.getWorldPosition(_pw);
            const f = (_pw.x - xmin) / xspan;
            o.userData.status = "notstarted";
          }
        });
        partObjs = partObjsAll.filter((o) => !o.userData.__omit);
        const _ow = new THREE.Vector3();
        ordered = partObjs
          .map((o) => { o.getWorldPosition(_ow); return { o, r: BUILD_RANK[o.userData.role] ?? 5, x: _ow.x }; })
          .sort((a, b) => a.r - b.r || a.x - b.x)
          .map((e) => e.o);


        if (legendRef.current) {
          const _t = new THREE.Vector3();
          const order = supEls
            .map((s) => { s.obj.getWorldPosition(_t); return { g: s.obj.userData.group, x: _t.x }; })
            .sort((a, b) => a.x - b.x);
          legendRef.current.innerHTML =
            "<h3>SUPPORTS</h3>" +
            order.map((o) => `<div class="lr"><b>${o.g}</b><span>${o.g[0] === "A" ? "Abutment" : "Pier"}</span></div>`).join("") +
            '<div class="lr" style="margin-top:6px;color:#7c8aa0"><span>S1, S2\u2026 = spans</span></div>';
        }
        if (partsbarRef.current) {
          const bar = partsbarRef.current;
          bar.innerHTML = `<span class="lbl">PARTS \u00b7 ${partObjs.length}</span><button class="chip all" id="showall">\u25a3 Show all</button>`;
          partObjs.forEach((o) => {
            const u = o.userData;
            const chip = document.createElement("button");
            chip.className = "chip";
            chip.dataset.id = u.id;
            chip.innerHTML = `<span class="d" style="background:${u.status ? hex6(STC[u.status]) : "#8a93a3"}"></span>${u.id}`;
            chip.onclick = () => isolate(o, chip);
            bar.appendChild(chip);
          });
          const showAllBtn = bar.querySelector("#showall");
          if (showAllBtn) showAllBtn.onclick = showAll;
        }

        // Progress overlay starts OFF by default; user turns it on with the Progress button.
        setLoadState({ status: "ready" });
      } catch (err) {
        console.error("3D build failed:", err);
        setLoadState({ status: "error", message: String((err && err.message) || err) });
      }
    })();

    let spinning = true, wire = false;
    const allMats = Object.values(M);

    let progressOn = false, progSaved = [];
    function restoreProg() { progSaved.forEach(({ m, mat }) => (m.material = mat)); progSaved = []; }
    function paint(reveal) {
      restoreProg();
      const ord = ordered || [];
      const N = ord.length || 1;
      const cut = Math.round(reveal * N);
      ord.forEach((o, i) => {
        const built = i < cut;
        const st = o.userData.status || "notstarted";
        const ghost = built && st === "notstarted";
        const col = built ? STC[st] || 0x9e9e9e : 0x30425e;
        o.traverse((n) => {
          if (n.isMesh) {
            progSaved.push({ m: n, mat: n.material });
            const mm = n.material.clone();
            mm.color = new THREE.Color(col);
            mm.emissive = new THREE.Color(built && !ghost ? col : 0x000000);
            mm.emissiveIntensity = built && !ghost ? 0.1 : 0;
            mm.transparent = !built || ghost;
            mm.opacity = built ? (ghost ? 0.4 : 1) : 0.12;
            mm.depthWrite = built && !ghost;
            mm.metalness = 0;
            mm.roughness = 0.82;
            n.material = mm;
          }
        });
      });
      const built = ord.slice(0, cut);
      const c = { completed: 0, almost: 0, inprogress: 0, notstarted: 0 };
      built.forEach((o) => (c[o.userData.status] = (c[o.userData.status] || 0) + 1));
      const objs = partObjs || [];
      const pv = (o) => (o.userData.pct != null ? o.userData.pct : o.userData.status === "completed" ? 1 : o.userData.status === "almost" ? 0.95 : o.userData.status === "inprogress" ? 0.5 : 0);
      const overall = (REALPROG && REALPROG["__overall"] != null) ? Math.round(REALPROG["__overall"] * 100)
        : (objs.length ? Math.round((objs.reduce((a, o) => a + pv(o), 0) / objs.length) * 100) : 0);   // weighted bridge % (SUM structure_per) when available
      if (proglegendRef.current) {
        proglegendRef.current.innerHTML =
          "<h3>PROGRESS" + (REALPROG ? " \u00b7 LIVE (PMIS)" : " \u00b7 DEMO") + "</h3>" +
          ["completed", "almost", "inprogress", "notstarted"]
            .map((s) => `<div class="pr"><span class="dot" style="background:${hex6(STC[s])}"></span>${STL[s]}<span class="n">${c[s] || 0}</span></div>`)
            .join("") +
          `<div class="ov">Bridge \u00b7 ${overall}%<div class="bar"><i style="width:${overall}%"></i></div></div>`;
        proglegendRef.current.style.display = "block";
      }
    }
    function setProgress(on) {
      progressOn = on;
      setProgOn(on);
      if (!on) {
        restoreProg();
        if (proglegendRef.current) proglegendRef.current.style.display = "none";
        if (timelineRef.current) timelineRef.current.style.display = "none";
        return;
      }
      if (timelineRef.current) timelineRef.current.style.display = "flex";
      // Show the bridge's ACTUAL per-part status by default: colour EVERY finished part, regardless of
      // where it falls in the build order. The old default cut the reveal at the weighted overall %
      // (e.g. 42%), which wrongly hid parts that are actually complete but built later in the sequence
      // (side walls, top haunch, top slab) - you only saw them by dragging the bar to 100%. The slider
      // stays as an optional construction REPLAY: drag left to step back through the build order. The
      // headline weighted % still shows in the progress legend ("Bridge · NN%").
      const _dp = (config && config.dbProgress) || {};
      const _fmt = (d) => { if (!d) return null; try { return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); } catch (e) { return String(d); } };
      const _d0 = _fmt(_dp.minDate), _d1 = _fmt(_dp.maxDate);
      if (tlRef.current) tlRef.current.value = "100";
      if (tlpctRef.current) tlpctRef.current.textContent = "100%";
      if (tlnoteRef.current) tlnoteRef.current.textContent =
        (_d0 && _d1) ? `${_d0} → ${_d1} · actual status` : (REALPROG ? "actual status · drag to replay build" : "demo sweep");
      paint(1);
    }

    const GST = ["xray", "solid", "off"];
    let curGround = groundMode;
    let gi = GST.indexOf(curGround);
    function nudge(dx, dy) {
      if (!root) return;
      const step = 4;
      camera.updateMatrixWorld();
      const e = camera.matrixWorld.elements;
      const right = new THREE.Vector3(e[0], e[1], e[2]).normalize();
      const up = new THREE.Vector3(e[4], e[5], e[6]).normalize();
      root.position.addScaledVector(right, dx * step).addScaledVector(up, dy * step);
    }

    const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let selected = null, savedMats = [], downXY = null;
    function clearSel() { savedMats.forEach(({ mesh, mat }) => (mesh.material = mat)); savedMats = []; selected = null; }
    function selectPart(o) {
      clearSel();
      selected = o;
      o.traverse((n) => {
        if (n.isMesh) {
          savedMats.push({ mesh: n, mat: n.material });
          const m = n.material.clone();
          m.emissive = new THREE.Color(0x2f6bff);
          m.emissiveIntensity = 0.55;
          n.material = m;
        }
      });
    }
    function showInfoPanelFor(u) {
      if (!inspRef.current) return;
      if (!u) { inspRef.current.style.display = "none"; return; }
      inspRef.current.style.display = "block";
      inspRef.current.innerHTML =
        `<div class="ih">${u.label || u.id}</div>` +
        `<div class="ir"><span>ID</span><b>${u.id}</b></div>` +
        `<div class="ir"><span>Part</span><b>${u.role}</b></div>` +
        `<div class="ir"><span>Type</span><b>${u.kind || "\u2014"}</b></div>` +
        `<div class="ir"><span>Group</span><b>${u.group || "\u2014"}</b></div>` +
        `<div class="ir"><span>Source</span><b>${u.source || "\u2014"}</b></div>` +
        (u.status ? `<div class="ir"><span>Progress</span><b style="color:${hex6(STC[u.status] || 0x8a93a3)}">${STL[u.status] || "\u2014"}</b></div>` : "") +
        `<button id="insp-close">Close</button>`;
      const closeBtn = inspRef.current.querySelector("#insp-close");
      if (closeBtn) closeBtn.onclick = () => { clearSel(); showInfoPanelFor(null); };
    }
    function onPointerDown(e) { downXY = [e.clientX, e.clientY]; }
    function onPointerUp(e) {
      if (!downXY) return;
      const moved = Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]);
      downXY = null;
      if (moved > 5 || !root) return;
      ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObject(root, true);
      if (!hits.length) { clearSel(); showInfoPanelFor(null); return; }
      let o = hits[0].object;
      while (o && !(o.userData && o.userData.part)) o = o.parent;
      if (o) { selectPart(o); showInfoPanelFor(o.userData); spinning = false; setSpinOn(false); }
      else { clearSel(); showInfoPanelFor(null); }
    }
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    cleanupFns.push(() => renderer.domElement.removeEventListener("pointerdown", onPointerDown));
    cleanupFns.push(() => renderer.domElement.removeEventListener("pointerup", onPointerUp));

    function hideCtxMenu() { if (ctxRef.current) ctxRef.current.style.display = "none"; }
    function showCtxMenu(u, x, y) {
      if (!ctxRef.current || !u) return;
      const menu = ctxRef.current;
      const left = Math.min(x, window.innerWidth - 210);
      const top = Math.min(y, window.innerHeight - 190);
      menu.style.left = left + "px";
      menu.style.top = top + "px";
      menu.style.display = "block";
      menu.innerHTML =
        `<div class="ctxlbl">${u.label || u.id}</div>` +
        `<button data-act="rfi">Create Work RFI</button>` +
        `<button data-act="issue">Create Issue</button>` +
        `<button data-act="drawings">View Drawings</button>`;
      menu.querySelectorAll("button").forEach((btn) => {
        btn.onclick = () => {
          hideCtxMenu();
          const act = btn.getAttribute("data-act");
          if (act === "rfi") {
            setRfiContext({
              project: bridgeSel && bridgeSel.project,
              contract: bridgeSel && bridgeSel.contract,
              structureType: (bridgeSel && bridgeSel.type) || u.kind || "",
              structure: (bridgeSel && bridgeSel.code) || u.label || "",
              component: u.role || "",
              element: u.kind || "",
            });
            navigate("/rfi/create-work");
          } else if (act === "rfidetails") {
            setRfiContext({
              project: bridgeSel && bridgeSel.project,
              contract: bridgeSel && bridgeSel.contract,
              structureType: (bridgeSel && bridgeSel.type) || u.kind || "",
              structure: (bridgeSel && bridgeSel.code) || u.label || "",
              component: u.role || "",
              element: u.kind || "",
            });
            navigate("/rfi/work-list");
          }
        };
      });
    }
    function onContextMenu(e) {
      if (!root) return;
      e.preventDefault();
      ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObject(root, true);
      if (!hits.length) { hideCtxMenu(); return; }
      let o = hits[0].object;
      while (o && !(o.userData && o.userData.part)) o = o.parent;
      if (!o) { hideCtxMenu(); return; }
      selectPart(o);
      showInfoPanelFor(o.userData);
      showCtxMenu(o.userData, e.clientX, e.clientY);
    }
    function onDocPointerDown(e) {
      if (ctxRef.current && ctxRef.current.style.display === "block" && !ctxRef.current.contains(e.target)) {
        hideCtxMenu();
      }
    }
    renderer.domElement.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("pointerdown", onDocPointerDown);
    cleanupFns.push(() => renderer.domElement.removeEventListener("contextmenu", onContextMenu));
    cleanupFns.push(() => document.removeEventListener("pointerdown", onDocPointerDown));

    function frameOn(obj) {
      const bb = new THREE.Box3().setFromObject(obj);
      const sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
      const r = Math.max(sz.x, sz.y, sz.z) * 1.5 + 5;
      controls.target.copy(c);
      camera.position.set(c.x + r * 0.8, c.y + r * 0.65, c.z + r * 0.95);
      controls.update();
    }
    function isolate(obj, chip) {
      spinning = false; setSpinOn(false);
      partObjs.forEach((o) => (o.visible = o === obj));
      if (partsbarRef.current) {
        partsbarRef.current.querySelectorAll(".chip").forEach((c) => c.classList.remove("on"));
        if (chip) { chip.classList.add("on"); chip.scrollIntoView({ inline: "center", block: "nearest" }); }
      }
      selectPart(obj);
      showInfoPanelFor(obj.userData);
      frameOn(obj);
    }
    function showAll() {
      partObjs.forEach((o) => (o.visible = true));
      if (partsbarRef.current) partsbarRef.current.querySelectorAll(".chip").forEach((c) => c.classList.remove("on"));
      clearSel();
      showInfoPanelFor(null);
    }

    function onResize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
    window.addEventListener("resize", onResize);
    cleanupFns.push(() => window.removeEventListener("resize", onResize));

    const _lv = new THREE.Vector3();
    function placeLabels() {
      supEls.forEach((L) => {
        L.obj.getWorldPosition(_lv);
        _lv.y += 6;
        _lv.project(camera);
        if (_lv.z > 1) { L.el.style.display = "none"; return; }
        L.el.style.display = "block";
        L.el.style.left = (_lv.x * 0.5 + 0.5) * window.innerWidth + "px";
        L.el.style.top = (-_lv.y * 0.5 + 0.5) * window.innerHeight + "px";
        L.el.style.transform = "translate(-50%,-100%)";
      });
    }
    function loop() {
      animId = requestAnimationFrame(loop);
      if (spinning && root) root.rotation.y += 0.0022;
      controls.update();
      placeLabels();
      renderer.render(scene, camera);
    }
    loop();


    controlsApi.current = {
      toggleSpin: () => { spinning = !spinning; setSpinOn(spinning); },
      toggleWire: () => { wire = !wire; setWireOn(wire); allMats.forEach((m) => (m.wireframe = wire)); },
      toggleProgress: () => setProgress(!progressOn),
      cycleGround: () => { gi = (gi + 1) % GST.length; curGround = GST[gi]; applyGround(curGround); setGroundMode(curGround); },
      onTimelineInput: (v) => {
        if (tlpctRef.current) tlpctRef.current.textContent = v + "%";
        if (!progressOn) setProgress(true);
        paint(v / 100);
      },
      nudge,
      resetPosition: () => { if (root) root.position.set(0, 0, 0); },
    };

    return () => {
      disposed = true;
      if (animId) cancelAnimationFrame(animId);
      cleanupFns.forEach((fn) => fn());
      labelEls.forEach((el) => el.remove());
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  async function openRfis() {
    const info = getBridgeInfo();
    const name = (info && info.name) || "";
    setRfiPanel({ loading: true, name });
    try {
      const rows = await getBridgeRfis(name);
      setRfiPanel({ rows: rows || [], name });
    } catch (e) {
      setRfiPanel({ error: (e && e.message) || "Failed to load RFIs", name });
    }
  }

  return (
    <div className="bridgeviewer-page">
      <canvas id="c" ref={canvasRef} />
      {showInfoPanel && (
        <div className="hud" ref={hudRef}>
          <h1 ref={titleRef}>{libInfo ? libInfo.title : "Bridge \u2014 realistic 3D"}</h1>
          {/* only the structure name is shown — no subtitle, no parts-used breakdown */}
          <p ref={subRef} style={{ display: "none" }} />
          <div className="lib" ref={libRef} style={{ display: "none" }} />
        </div>
      )}
      <button className="backbtn" onClick={() => (onBack ? onBack(returnTo.current) : navigate(returnTo.current.replace(/^\/erpmis/, "") || "/"))}>&larr; Back</button>
      <div className="btns">
        <button className={progOn ? "on" : ""} onClick={() => controlsApi.current.toggleProgress?.()}>Progress</button>
        <button onClick={() => controlsApi.current.cycleGround?.()}>
          Ground: {groundMode === "xray" ? "X-ray" : groundMode === "solid" ? "Solid" : "Off"}
        </button>
        <button className={spinOn ? "on" : ""} onClick={() => controlsApi.current.toggleSpin?.()}>{spinOn ? "\u23f8" : "\u25b6"} Spin</button>
        <button className={wireOn ? "on" : ""} onClick={() => controlsApi.current.toggleWire?.()}>Wireframe</button>
        <button onClick={openRfis}>RFIs</button>
      </div>

      {loadState.status === "loading" && <div className="loading">Loading model…</div>}
      {loadState.status === "error" && (
        <div className="loading" style={{ background: "#0b1320", color: "#ffb4b4", padding: 28, textAlign: "center", opacity: 1 }}>
          <div style={{ maxWidth: 540, lineHeight: 1.5 }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#ffd7d7", marginBottom: 10 }}>Could not build this 3D model</div>
            <div style={{ fontSize: 12.5, color: "#f0a0a0", fontFamily: "monospace", wordBreak: "break-word" }}>{loadState.message}</div>
            <div style={{ fontSize: 11.5, color: "#90a4be", marginTop: 14 }}>Check the browser console for the full stack trace.</div>
          </div>
        </div>
      )}

      <div className="insp" ref={inspRef} />
      <div className="ctxmenu" ref={ctxRef} />
      <div className="tip">Click any part to inspect it</div>
      <div className="timeline" ref={timelineRef} style={{ display: "none" }}>
        <label>BUILD&nbsp;TIMELINE</label>
        <input
          ref={tlRef}
          type="range"
          min="0"
          max="100"
          defaultValue="100"
          onInput={(e) => controlsApi.current.onTimelineInput?.(+e.target.value)}
        />
        <span className="tlpct" ref={tlpctRef}>100%</span>
        <span className="note" ref={tlnoteRef} />
      </div>
      <div className="proglegend" ref={proglegendRef} />
      <div className="partsbar" ref={partsbarRef} />
      <div className="pad">
        <div className="lbl">MOVE</div>
        <button onClick={() => controlsApi.current.nudge?.(0, 1)}>↑</button>
        <div className="padmid">
          <button onClick={() => controlsApi.current.nudge?.(-1, 0)}>←</button>
          <button onClick={() => controlsApi.current.resetPosition?.()}>⊙</button>
          <button onClick={() => controlsApi.current.nudge?.(1, 0)}>→</button>
        </div>
        <button onClick={() => controlsApi.current.nudge?.(0, -1)}>↓</button>
      </div>
      {rfiPanel && (
        <div onClick={() => setRfiPanel(null)} style={{ position: "fixed", inset: 0, background: "rgba(6,12,22,.55)", zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#0e1726", color: "#dbe6f3", border: "1px solid #2b3f5c", borderRadius: 12, width: "min(920px,94vw)", maxHeight: "82vh", overflow: "auto", padding: "14px 16px", boxShadow: "0 10px 40px rgba(0,0,0,.5)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 14.5 }}>RFIs: {rfiPanel.name || "Bridge"}{rfiPanel.rows ? ` (${rfiPanel.rows.length})` : ""}</div>
              <button onClick={() => setRfiPanel(null)} style={{ background: "#2563eb", color: "#fff", border: 0, borderRadius: 7, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}>Close</button>
            </div>
            {rfiPanel.loading ? (
              <div style={{ padding: "18px 4px", color: "#90a4be" }}>Loading RFIs...</div>
            ) : rfiPanel.error ? (
              <div style={{ padding: "18px 4px", color: "#ffb4b4" }}>{rfiPanel.error}</div>
            ) : !rfiPanel.rows || !rfiPanel.rows.length ? (
              <div style={{ padding: "18px 4px", color: "#90a4be" }}>No RFIs recorded for this structure.</div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr>
                    {["RFI ID", "Component", "Element", "Status", "Submitted", "Open"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "6px 8px", borderBottom: "1px solid #2b3f5c", color: "#90a4be", position: "sticky", top: 0, background: "#0e1726" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rfiPanel.rows.map((r, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #1b2740" }}>
                      <td style={{ padding: "6px 8px", fontFamily: "monospace", whiteSpace: "nowrap", color: "#cfe0f2" }}>{r.rfiId || "-"}</td>
                      <td style={{ padding: "6px 8px" }}>{r.component || "-"}</td>
                      <td style={{ padding: "6px 8px" }}>{r.element || "-"}</td>
                      <td style={{ padding: "6px 8px" }}>{r.status || "-"}</td>
                      <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{r.submission || "-"}</td>
                      <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>
                        {r.rfiId ? (
                          <span onClick={() => openRfiDoc(r.rfiId)} title="Open RFI PDF in a new tab"
                            style={{ color: "#7fc4ff", fontWeight: 700, textDecoration: "underline", cursor: "pointer" }}>Open</span>
                        ) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── UNIQUE SHAREABLE LINK per bridge ──────────────────────────────────────
// The existing /bridge-viewer route now also accepts the bridge in the URL:
//
//     /erpmis/bridge-viewer?project=P01&structure=MNB%2025%20CH%2025631%20(RCC%20BOX)
//
// Until now the 3D could only be opened by clicking a bridge on the execution strip chart
// (the click hands the bridge over in sessionStorage), so no bridge had a link other pages -
// e.g. the Progress Table - could attach. With ?project=&structure= present, we rebuild exactly
// what that click does (same p02 data, served instantly from the backend's warm cache) and then
// open the same viewer. Without those params, behaviour is unchanged.
const _norm = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();

function BridgeLinkLoader({ project, structure }) {
  const navigate = useNavigate();
  const { data, error, loading } = useFormation(project);
  const [state, setState] = useState("loading"); // loading | ready | notfound

  useEffect(() => {
    if (!data) return;
    const want = _norm(structure);
    const b = (data.bridges || []).find((x) => _norm(x.structure) === want);
    const placed = [];
    if (b) miniFor(b, placed);
    const p = placed[0];
    if (!p) { setState("notfound"); return; }
    setBridgeSelection({
      sel: { ...p.sel, project: data.project || project },
      cfg: p.cfg,
      progress: p.elements && Object.keys(p.elements).length ? p.elements : null,
      progressRows: p.rows && p.rows.length ? p.rows : null,
      returnTo: `/erpmis/execution-strip-chart/${project}`,
      info: p.info || {},
    });
    setState("ready");
  }, [data, structure, project]);

  // Back: return to wherever the link was clicked from (e.g. the Progress Table);
  // if it was opened in a fresh tab, fall back to the project's strip chart.
  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(`/execution-strip-chart/${project}`);
  };

  const box = (msg) => (
    <div style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
                  background: "#0f1b2d", color: "#e6edf7", font: "14px system-ui, sans-serif", textAlign: "center", padding: 24 }}>
      {msg}
    </div>
  );
  if (error) return box(String(error));
  if (loading || state === "loading") return box(`Opening 3D model of ${structure}…`);
  if (state === "notfound") return box(`No 3D model found for "${structure}" in project ${project}.`);
  return <BridgeViewerCore onBack={goBack} />;
}

export default function BridgeViewer(props) {
  const qs = new URLSearchParams(window.location.search);
  const project = qs.get("project");
  const structure = qs.get("structure");
  // Only the standalone route (no onBack from a parent overlay) honours the link params.
  if (!props.onBack && project && structure) return <BridgeLinkLoader project={project} structure={structure} />;
  return <BridgeViewerCore {...props} />;
}
