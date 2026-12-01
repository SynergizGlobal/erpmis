// bridge3d/viewer.js
// ════════════════════════════════════════════════════════════════
//  The viewer shell: scene / lights / camera / controls / nav sphere /
//  raycaster + info panel / KPIs / filters / scrub timeline / render
//  loop. Owns rebuild(), which re-runs the assembler whenever the scrub
//  changes. Ported from bridge-monitor-mockup.html, generalized to read
//  the config + type recipe instead of a hardcoded PROJECT.
//
//  Entry point:  runViewer(config, typeEntry)
// ════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as infra from './infra.js';
import { assemble, bounds } from './assembler.js';
import { activityScore, seqProgressPct, getScrub, setScrub, MONTH_COUNT, monthLabel, prettyKey,
         setDbProgress, clearDbProgress, dbActive, dbMonths, setDbMonth, buildDbContext } from './status.js';
import { CATEGORY_ORDER } from './types.js';

export function runViewer(config, typeEntry) {
  const { PALETTE } = infra;
  const ACTIVE = PALETTE.ACTIVE;   // blue = Planned
  const ACTUAL = PALETTE.ACTUAL;   // green = Actual
  const DELAYED = PALETTE.DELAYED; // orange = Delay

  // Real DB progress (component_scurve) drives the month bar when present;
  // otherwise the synthetic SCRUB timeline is used.
  if (config.dbProgress && config.dbProgress.components && config.dbProgress.components.length) {
    setDbProgress(buildDbContext(config.dbProgress.components));
  } else { clearDbProgress(); }

  // ── Scene framing derived from the model ──
  const B = bounds(config, typeEntry);
  const SCENE_LEN = B.SCENE_LEN, SCENE_MID = B.SCENE_MID, PILE_H = B.PILE_H;

  // ════════════════════════════════════════════════════════════
  //  RENDERER / SCENE / CAMERA
  // ════════════════════════════════════════════════════════════
  const container = document.getElementById('canvas-container');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.BG);
  scene.fog = new THREE.Fog(PALETTE.BG, 100, 200);

  const camera = new THREE.PerspectiveCamera(30, container.clientWidth / container.clientHeight, 0.1, 500);
  const ISO_POS = [SCENE_MID + 22, 18, 26];
  const ISO_TGT = [SCENE_MID, 3.5, 0];
  camera.position.set(...ISO_POS);
  camera.lookAt(...ISO_TGT);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...ISO_TGT);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 12;
  controls.maxDistance = 80;
  controls.minPolarAngle = Math.PI / 9;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.update();

  scene.add(new THREE.AmbientLight(0xffffff, 0.95));
  const sun = new THREE.DirectionalLight(0xffffff, 0.85);
  sun.position.set(SCENE_MID + 12, 28, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.near = 1; sc.far = 120;
  sc.left = -20; sc.right = SCENE_LEN + 5;
  sc.top = 24; sc.bottom = -12;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xeaf1fa, 0xf5f7fa, 0.45));

  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(SCENE_LEN + 30, 60),
    new THREE.ShadowMaterial({ opacity: 0.16, color: 0x000000 })
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.set(SCENE_MID, 0, 0);
  groundShadow.receiveShadow = true;
  scene.add(groundShadow);

  const soilBox = new THREE.Mesh(
    new THREE.BoxGeometry(SCENE_LEN + 26, PILE_H + 0.2, 14),
    new THREE.MeshStandardMaterial({ color: PALETTE.SOIL, transparent: true, opacity: 0.32, roughness: 1, depthWrite: false })
  );
  soilBox.position.set(SCENE_MID, -(PILE_H + 0.2) / 2, 0);
  scene.add(soilBox);
  for (let i = 0; i < 2; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(SCENE_LEN + 26.4, 0.04, 14.2),
      new THREE.MeshBasicMaterial({ color: '#9d8a72', transparent: true, opacity: 0.22, depthWrite: false })
    );
    stripe.position.set(SCENE_MID, -0.7 - i * 1.2, 0);
    scene.add(stripe);
  }

  const grid = new THREE.GridHelper(SCENE_LEN + 30, 30, PALETTE.GRID_MAJ, PALETTE.GRID_MIN);
  grid.position.set(SCENE_MID, 0.002, 0);
  grid.material.transparent = true; grid.material.opacity = 0.8;
  scene.add(grid);

  const bridgeGroup = new THREE.Group();
  scene.add(bridgeGroup);

  // The build context carries infra + the current interactive[] list.
  const ctx = { infra, interactive: [] };

  // ════════════════════════════════════════════════════════════
  //  REBUILD (re-run the assembler; keep shared GPU resources alive)
  // ════════════════════════════════════════════════════════════
  function rebuild() {
    bridgeGroup.traverse(o => {
      if (o.isMesh || o.isLineSegments || o.isLine) {
        if (o.geometry && !infra.SHARED_GEOS.has(o.geometry)) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(infra.disposeMaterial);
      } else if (o.isSprite) {
        infra.disposeMaterial(o.material);
      }
    });
    while (bridgeGroup.children.length > 0) bridgeGroup.remove(bridgeGroup.children[0]);

    const result = assemble(config, typeEntry, ctx);
    bridgeGroup.add(result.group);

    renderKPIs();
    applyFilter(currentFilter);
  }

  // ════════════════════════════════════════════════════════════
  //  FILTERS (built from the type recipe)
  // ════════════════════════════════════════════════════════════
  let currentFilter = 'all';
  const STATE_SCORE = { done: 1, 'in-progress': 0.5, pending: 0 };

  // Distinct element categories in the current model, with each element's state.
  function elementsByCategory() {
    const map = new Map();
    ctx.interactive.forEach(o => {
      const el = o.userData && o.userData.element;
      if (!el) return;
      if (!map.has(el)) map.set(el, []);
      map.get(el).push(o.userData.state || 'pending');
    });
    return map;
  }
  function orderedCategories(map) {
    const ranked = CATEGORY_ORDER.filter(c => map.has(c));
    const extra = Array.from(map.keys()).filter(c => !CATEGORY_ORDER.includes(c)).sort();
    return [...ranked, ...extra];
  }

  // Filter chips derived from whatever categories the model contains — any
  // bridge type gets the right chips with zero per-type configuration.
  function buildFilters() {
    const cats = orderedCategories(elementsByCategory());
    const host = document.getElementById('filter-row');
    host.innerHTML = '';
    const chip = (id, label, active) => {
      const b = document.createElement('span');
      b.className = 'filter-btn' + (active ? ' active' : '');
      b.dataset.filter = id; b.textContent = label;
      b.addEventListener('click', () => applyFilter(id));
      host.appendChild(b);
    };
    chip('all', 'ALL', currentFilter === 'all');
    cats.forEach(c => chip(c, c.toUpperCase(), currentFilter === c));
  }
  function applyFilter(filter) {
    currentFilter = filter;
    bridgeGroup.traverse(obj => {
      if (obj.userData && obj.userData.element) {
        obj.visible = (filter === 'all' || obj.userData.element === filter);
      }
    });
    document.querySelectorAll('#filter-row .filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === filter));
  }

  // ════════════════════════════════════════════════════════════
  //  KPIs + STAGE TRACK (derived from the model — works for any type)
  // ════════════════════════════════════════════════════════════
  function buildKpis() {
    const host = document.getElementById('kpis');
    host.innerHTML = '';
    [['overall', 'Overall'], ['done', 'Elements'], ['type', 'Type'], ['status', 'Status']].forEach(([kind, label]) => {
      const wrap = document.createElement('div'); wrap.className = 'kpi';
      const lbl = document.createElement('div'); lbl.className = 'kpi-label'; lbl.textContent = label;
      const val = document.createElement('div'); val.className = 'kpi-value'; val.id = `kpi-${kind}`; val.textContent = '—';
      wrap.appendChild(lbl); wrap.appendChild(val); host.appendChild(wrap);
    });
  }
  function setKpi(kind, text, color) {
    const el = document.getElementById(`kpi-${kind}`);
    if (!el) return;
    el.textContent = text;
    if (color) el.style.color = color;
  }

  function renderKPIs() {
    const map = elementsByCategory();
    let total = 0, score = 0, done = 0;
    map.forEach(states => states.forEach(s => {
      total++; const v = STATE_SCORE[s] != null ? STATE_SCORE[s] : 0; score += v; if (s === 'done') done++;
    }));
    const overall = total ? Math.round((score / total) * 100) : 0;
    const delayed = (config.supports || []).some(s => s.delayed);

    setKpi('overall', overall + '%', ACTUAL);
    setKpi('done', `${done}/${total}`);
    setKpi('type', config.meta.type || '—');
    setKpi('status', delayed ? 'DELAYED' : 'ON TRACK', delayed ? DELAYED : ACTUAL);

    const pctEl = document.getElementById('overall-pct');
    if (pctEl) pctEl.textContent = overall;

    const track = document.getElementById('stage-track');
    track.innerHTML = '';
    orderedCategories(map).forEach(cat => {
      const states = map.get(cat);
      const g = states.length ? states.reduce((a, s) => a + (STATE_SCORE[s] != null ? STATE_SCORE[s] : 0), 0) / states.length : 0;
      const seg = document.createElement('div');
      seg.className = 'stage-seg' + (g >= 0.999 ? ' done' : '');
      seg.style.flex = '1';
      seg.title = `${cat} · ${Math.round(g * 100)}%`;
      seg.style.background = g >= 0.999 ? ACTUAL : g > 0 ? `linear-gradient(to right, ${ACTUAL} ${g * 100}%, #cbd5e1 ${g * 100}%)` : '#e2e8f0';
      track.appendChild(seg);
    });
  }

  // ════════════════════════════════════════════════════════════
  //  INTERACTION (raycaster + info panel)
  // ════════════════════════════════════════════════════════════
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null, hoveredOrig = null;

  renderer.domElement.addEventListener('pointermove', e => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  });
  renderer.domElement.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(ctx.interactive.filter(o => o.visible), false);
    if (hits.length > 0) showInfo(hits[0].object.userData);
    else hideInfo();
  });

  function statusBadge(s) {
    const cls = s === 'done' ? 'status-done' : s === 'in-progress' ? 'status-in-progress' : 'status-pending';
    return `<span class="activity-status ${cls}">${s.replace('-', ' ')}</span>`;
  }
  function showInfo(ud) {
    const panel = document.getElementById('info');
    let pct = null;
    if (ud.progressOrder && ud.progressData) pct = seqProgressPct(ud.progressData, ud.progressOrder);
    else if (ud.activities && typeof ud.activities === 'object' && !('status' in ud.activities)) pct = seqProgressPct(ud.activities, Object.keys(ud.activities));
    else if (ud.activities && typeof ud.activities === 'object' && 'status' in ud.activities) pct = Math.round(activityScore(ud.activities.status) * 100 * getScrub());

    let html = `
      <div class="info-kind">${ud.parent || ''} · ${ud.element}</div>
      <div class="info-id">${ud.subElement || ud.element}</div>
      <div class="info-row"><span class="info-key">State</span><span class="info-val" style="color:${ud.state === 'done' ? ACTUAL : ud.state === 'in-progress' ? ACTIVE : '#94a3b8'}">${(ud.state || '').replace('-', ' ').toUpperCase()}</span></div>
      ${pct != null ? `<div class="info-row"><span class="info-key">Progress</span><span class="info-val">${pct}%</span></div>` : ''}
      ${ud.delayed ? '<div class="info-row"><span class="info-key">Alert</span><span class="badge-delayed">DELAYED</span></div>' : ''}
    `;
    if (ud.activities && typeof ud.activities === 'object') {
      if ('status' in ud.activities) {
        html += `<div class="info-sub"><div class="info-sub-title">Activity</div>
          <div class="activity-row"><span class="activity-name">${ud.subElement}</span>${statusBadge(ud.activities.status)}</div></div>`;
      } else {
        html += '<div class="info-sub"><div class="info-sub-title">Activities</div>';
        Object.entries(ud.activities).forEach(([k, v]) => {
          if (typeof v === 'string') html += `<div class="activity-row"><span class="activity-name">${prettyKey(k)}</span>${statusBadge(v)}</div>`;
        });
        const segs = Object.keys(ud.activities).map(k => {
          const v = ud.activities[k];
          const col = v === 'done' ? ACTUAL : v === 'in-progress' ? ACTIVE : '#e2e8f0';
          return `<div style="flex:1; background:${col}"></div>`;
        });
        if (segs.length) html += `<div class="mini-progress">${segs.join('')}</div>`;
        html += '</div>';
      }
    }
    if (ud.extras) {
      html += '<div class="info-sub"><div class="info-sub-title">Related</div>';
      Object.entries(ud.extras).forEach(([k, v]) => {
        if (typeof v === 'string') html += `<div class="activity-row"><span class="activity-name">${k}</span>${statusBadge(v)}</div>`;
      });
      html += '</div>';
    }
    panel.innerHTML = html;
    panel.classList.add('visible');
  }
  function hideInfo() { document.getElementById('info').classList.remove('visible'); }

  // ════════════════════════════════════════════════════════════
  //  VIEW PRESETS & CAMERA HELPERS
  // ════════════════════════════════════════════════════════════
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const v = btn.dataset.view;
      if (v === 'iso')  flyTo(ISO_POS, ISO_TGT);
      if (v === 'side') flyTo([SCENE_MID, 10, 35], [SCENE_MID, 4, 0]);
      if (v === 'top')  flyTo([SCENE_MID, 50, 0.01], [SCENE_MID, 0, 0]);
      if (v === 'end')  flyTo([SCENE_MID + 30, 12, 0], [SCENE_MID, 4, 0]);
    });
  });
  function flyTo(pos, tgt) {
    const sp = camera.position.clone(), st = controls.target.clone();
    const ep = new THREE.Vector3(...pos), et = new THREE.Vector3(...tgt);
    const t0 = performance.now(), dur = 720;
    (function step() {
      const t = Math.min(1, (performance.now() - t0) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      camera.position.lerpVectors(sp, ep, e);
      controls.target.lerpVectors(st, et, e);
      controls.update();
      if (t < 1) requestAnimationFrame(step);
    })();
  }
  function rotateAroundTarget(deg) {
    const angle = THREE.MathUtils.degToRad(deg);
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    camera.position.copy(controls.target.clone().add(offset));
    controls.update();
  }
  function tilt(deg) {
    const angle = THREE.MathUtils.degToRad(deg);
    const offset = camera.position.clone().sub(controls.target);
    const horizAxis = new THREE.Vector3().crossVectors(offset, new THREE.Vector3(0, 1, 0)).normalize();
    const rotated = offset.clone().applyAxisAngle(horizAxis, angle);
    const polar = rotated.angleTo(new THREE.Vector3(0, 1, 0));
    if (polar < controls.minPolarAngle + 0.01 || polar > controls.maxPolarAngle - 0.01) return;
    camera.position.copy(controls.target.clone().add(rotated));
    controls.update();
  }
  function zoom(factor) {
    const dir = camera.position.clone().sub(controls.target);
    const newLen = THREE.MathUtils.clamp(dir.length() * factor, controls.minDistance, controls.maxDistance);
    dir.setLength(newLen);
    camera.position.copy(controls.target.clone().add(dir));
    controls.update();
  }
  document.querySelectorAll('.cam-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = btn.dataset.cam;
      if (a === 'rot-cw')    rotateAroundTarget(-15);
      if (a === 'rot-ccw')   rotateAroundTarget(15);
      if (a === 'tilt-up')   tilt(-8);
      if (a === 'tilt-down') tilt(8);
      if (a === 'zoom-in')   zoom(0.85);
      if (a === 'zoom-out')  zoom(1.18);
      if (a === 'home')      flyTo(ISO_POS, ISO_TGT);
    });
  });

  // ════════════════════════════════════════════════════════════
  //  NAVIGATION SPHERE
  // ════════════════════════════════════════════════════════════
  const navCanvas = document.getElementById('nav-canvas');
  const navRenderer = new THREE.WebGLRenderer({ canvas: navCanvas, antialias: true, alpha: true });
  navRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  navRenderer.setSize(110, 110, false);
  navRenderer.setClearColor(0x000000, 0);
  const navScene = new THREE.Scene();
  const navCam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  navCam.position.set(0, 0, 8);
  navCam.lookAt(0, 0, 0);
  const navPivot = new THREE.Group();
  navScene.add(navPivot);
  const navSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 32, 24),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.5, metalness: 0.05 })
  );
  navPivot.add(navSphere);
  function navAxis(dir, color, label) {
    const grp = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 12), new THREE.MeshBasicMaterial({ color }));
    rod.position.y = 0.7; grp.add(rod);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
    ball.position.y = 1.55; grp.add(ball);
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = color; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = "bold 34px 'Segoe UI', Roboto, sans-serif";
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 32, 34);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    lbl.position.set(0, 1.55, 0); lbl.scale.set(0.58, 0.58, 1); grp.add(lbl);
    if (dir === 'x')       grp.rotation.z = -Math.PI / 2;
    else if (dir === '-x') grp.rotation.z = Math.PI / 2;
    else if (dir === '-y') grp.rotation.z = Math.PI;
    else if (dir === 'z')  grp.rotation.x = Math.PI / 2;
    else if (dir === '-z') grp.rotation.x = -Math.PI / 2;
    return grp;
  }
  navPivot.add(navAxis('y', '#2563eb', 'T'));
  navPivot.add(navAxis('-y', '#94a3b8', 'B'));
  navPivot.add(navAxis('x', '#f97316', 'E'));
  navPivot.add(navAxis('-x', '#94a3b8', 'W'));
  navPivot.add(navAxis('z', '#2563eb', 'N'));
  navPivot.add(navAxis('-z', '#f97316', 'S'));
  navScene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const navLight = new THREE.DirectionalLight(0xffffff, 0.6);
  navLight.position.set(2, 3, 4);
  navScene.add(navLight);

  let navDrag = false; let navLast = { x: 0, y: 0 };
  navCanvas.addEventListener('mousedown', e => { navDrag = true; navLast = { x: e.clientX, y: e.clientY }; e.preventDefault(); });
  window.addEventListener('mouseup', () => navDrag = false);
  window.addEventListener('mousemove', e => {
    if (!navDrag) return;
    const dx = e.clientX - navLast.x; const dy = e.clientY - navLast.y;
    navLast = { x: e.clientX, y: e.clientY };
    rotateAroundTarget(-dx * 0.6); tilt(dy * 0.4);
  });
  navCanvas.addEventListener('dblclick', () => flyTo(ISO_POS, ISO_TGT));

  // ════════════════════════════════════════════════════════════
  //  TIME SCRUB
  // ════════════════════════════════════════════════════════════
  const scrub = document.getElementById('time-scrub');
  const scrubLbl = document.getElementById('time-label');
  let scrubDebounce = null;
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const fmtMonth = d => { const m = /^(\d{4})-(\d{2})/.exec(d); return m ? `${MON[+m[2] - 1]} ${m[1]}` : d; };

  if (dbActive()) {
    // Month bar spans the bridge's real component_scurve date range.
    const months = dbMonths();
    const last = months.length - 1;
    scrub.min = 0; scrub.max = last; scrub.value = last; scrub.step = 1;
    setDbMonth(last);
    scrubLbl.textContent = fmtMonth(months[last]);
    scrub.addEventListener('input', e => {
      const i = Number(e.target.value);
      setDbMonth(i);
      scrubLbl.textContent = fmtMonth(months[i]);
      clearTimeout(scrubDebounce);
      scrubDebounce = setTimeout(rebuild, 180);
    });
  } else {
    // Synthetic timeline for hand-built / form bridges.
    scrub.max = MONTH_COUNT;
    scrub.value = MONTH_COUNT;
    scrub.addEventListener('input', e => {
      const monthIdx = Number(e.target.value);
      setScrub(monthIdx / MONTH_COUNT);
      scrubLbl.textContent = monthLabel(monthIdx);
      clearTimeout(scrubDebounce);
      scrubDebounce = setTimeout(rebuild, 250);
    });
    scrubLbl.textContent = monthLabel(MONTH_COUNT);
  }

  // ════════════════════════════════════════════════════════════
  //  RENDER LOOP & RESIZE
  // ════════════════════════════════════════════════════════════
  function onResize() {
    const w = container.clientWidth, h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    infra.lineMats.forEach(m => m.resolution.set(w, h));
  }
  window.addEventListener('resize', onResize);

  function tick() {
    requestAnimationFrame(tick);
    controls.update();

    raycaster.setFromCamera(pointer, camera);
    const visible = ctx.interactive.filter(o => o.visible);
    const hits = raycaster.intersectObjects(visible, false);
    if (hits.length > 0 && hovered !== hits[0].object) {
      if (hovered && hoveredOrig && hovered.material) {
        hovered.material.emissive.setHex(hoveredOrig.emissive);
        hovered.material.emissiveIntensity = hoveredOrig.intensity;
      }
      hovered = hits[0].object;
      if (hovered.material && hovered.material.emissive) {
        hoveredOrig = { emissive: hovered.material.emissive.getHex(), intensity: hovered.material.emissiveIntensity };
        hovered.material.emissive.set(ACTIVE);
        hovered.material.emissiveIntensity = 0.45;
      }
      document.body.style.cursor = 'pointer';
    } else if (hits.length === 0 && hovered) {
      if (hovered.material && hoveredOrig) {
        hovered.material.emissive.setHex(hoveredOrig.emissive);
        hovered.material.emissiveIntensity = hoveredOrig.intensity;
      }
      hovered = null; hoveredOrig = null;
      document.body.style.cursor = 'default';
    }

    navPivot.quaternion.copy(camera.quaternion).invert();

    renderer.render(scene, camera);
    navRenderer.render(navScene, navCam);
  }

  // ── Header brand text from config ──
  const brandTitle = document.getElementById('brand-title');
  const brandSub = document.getElementById('brand-sub');
  if (brandTitle) brandTitle.textContent = `${config.meta.code ? config.meta.code + ' · ' : ''}${config.meta.type}`.toUpperCase();
  if (brandSub) brandSub.textContent = config.meta.name || 'Construction monitor';

  // ── Boot ──
  buildKpis();
  rebuild();            // assemble + KPIs + apply current filter
  buildFilters();       // derive filter chips from the assembled model
  applyFilter('all');
  onResize();
  tick();
}
