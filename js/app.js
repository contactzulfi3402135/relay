/* Relay app: state, canvas, drag + connect, save/load.
   The run engine lives in run.js and talks to this file through window.Relay. */

const STORE_KEY = 'relay.workflow.v1';
const PORT_Y = 32; // px from node top to port centre

let uidCounter = 1;
function uid(prefix) { return prefix + '-' + (uidCounter++) + '-' + Math.random().toString(36).slice(2, 6); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function defaultState() {
  const t = { id: uid('n'), type: 'trigger-form', x: 40, y: 215 };
  const a = { id: uid('n'), type: 'agent', x: 330, y: 170, model: 0, tools: [true, true, true, true] };
  const e = { id: uid('n'), type: 'action-email', x: 636, y: 72 };
  const c = { id: uid('n'), type: 'action-crm', x: 636, y: 262 };
  const cal = { id: uid('n'), type: 'action-calendar', x: 636, y: 452 };
  return {
    name: 'New lead follow-up',
    nodes: [t, a, e, c, cal],
    edges: [
      { id: uid('e'), from: t.id, to: a.id },
      { id: uid('e'), from: a.id, to: e.id },
      { id: uid('e'), from: a.id, to: c.id },
      { id: uid('e'), from: a.id, to: cal.id }
    ],
    runs: 0,
    leadIndex: 0,
    crm: SEED_CRM.map(r => ({ ...r })),
    cal: SEED_CAL.map(r => ({ ...r }))
  };
}

/* Was there a saved workflow before this page loaded? The presentation
   layer uses it to decide whether the first run may play itself. */
const hadSavedState = (() => {
  try { return !!localStorage.getItem(STORE_KEY); } catch (err) { return false; }
})();

let state = loadState();
let selectedNodeId = null;
let selectedEdgeId = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.nodes) || !Array.isArray(s.edges)) return defaultState();
    s.crm = Array.isArray(s.crm) ? s.crm : SEED_CRM.map(r => ({ ...r }));
    s.cal = Array.isArray(s.cal) ? s.cal : SEED_CAL.map(r => ({ ...r }));
    return s;
  } catch (err) {
    return defaultState();
  }
}

let saveTimer = null;
function save(showDot) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (err) { /* storage full/blocked — keep going */ }
    if (showDot) {
      const dot = document.getElementById('savedDot');
      dot.classList.add('show');
      setTimeout(() => dot.classList.remove('show'), 1400);
    }
  }, 120);
}

/* ---------------- DOM refs ---------------- */

const canvas = document.getElementById('canvas');
const nodesLayer = document.getElementById('nodesLayer');
const edgesSvg = document.getElementById('edgesSvg');

function nodeById(id) { return state.nodes.find(n => n.id === id); }
function nodeEl(id) { return nodesLayer.querySelector('[data-node-id="' + id + '"]'); }
function canvasPoint(evt) {
  const r = canvas.getBoundingClientRect();
  return { x: evt.clientX - r.left, y: evt.clientY - r.top };
}

/* ---------------- nodes ---------------- */

function configHTML(node) {
  if (node.type === 'agent') {
    const opts = AGENT_MODELS.map((m, i) =>
      '<option value="' + i + '"' + (node.model === i ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
    const chips = AGENT_TOOLS.map((t, i) =>
      '<button type="button" class="chip' + (node.tools && node.tools[i] ? ' is-on' : '') + '" data-tool="' + i + '">' + esc(t) + '</button>').join('');
    return '<p class="field-label">Model</p><select class="agent-model">' + opts + '</select>' +
      '<p class="field-label">Tools it can use</p><div class="chips">' + chips + '</div>';
  }
  return '';
}

function renderNode(node) {
  const def = NODE_TYPES[node.type];
  const el = document.createElement('div');
  el.className = 'node';
  el.dataset.nodeId = node.id;
  el.dataset.kind = def.kind;
  el.style.left = node.x + 'px';
  el.style.top = node.y + 'px';
  el.innerHTML =
    (def.hasIn ? '<span class="port port-in" title="Input"></span>' : '') +
    (def.hasOut ? '<span class="port port-out" title="Drag to connect"></span>' : '') +
    '<button type="button" class="node-del" title="Remove block">&times;</button>' +
    '<div class="node-head">' +
      '<span class="node-icon">' + def.icon + '</span>' +
      '<span><span class="node-title">' + esc(def.title) + '</span>' +
      '<span class="node-sub" style="display:block">' + esc(def.sub) + '</span></span>' +
      '<span class="node-status"></span>' +
    '</div>' +
    '<div class="node-body"><div class="node-config">' + configHTML(node) + '</div><div class="node-runtime"></div></div>';

  // wire config controls
  const sel = el.querySelector('.agent-model');
  if (sel) sel.addEventListener('change', () => { node.model = Number(sel.value); save(false); });
  el.querySelectorAll('[data-tool]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.tool);
      node.tools[i] = !node.tools[i];
      btn.classList.toggle('is-on', node.tools[i]);
      save(false);
    });
  });
  el.querySelector('.node-del').addEventListener('click', (e) => { e.stopPropagation(); deleteNode(node.id); });

  // selection + drag
  el.addEventListener('pointerdown', (e) => {
    selectNode(node.id);
    if (e.target.closest('.port-out')) return; // connection drag handles itself
    if (!e.target.closest('.node-head')) return;
    startNodeDrag(e, node, el);
  });

  const out = el.querySelector('.port-out');
  if (out) out.addEventListener('pointerdown', (e) => { e.stopPropagation(); startConnect(e, node); });

  nodesLayer.appendChild(el);
  refreshNodeBody(el);
  return el;
}

function refreshNodeBody(el) {
  const body = el.querySelector('.node-body');
  const has = el.querySelector('.node-config').innerHTML.trim() !== '' ||
              el.querySelector('.node-runtime').innerHTML.trim() !== '';
  body.style.display = has ? '' : 'none';
}

function renderNodes() {
  nodesLayer.innerHTML = '';
  state.nodes.forEach(renderNode);
  if (selectedNodeId && nodeEl(selectedNodeId)) nodeEl(selectedNodeId).classList.add('is-selected');
}

function setNodeStatus(id, text, ok) {
  const el = nodeEl(id);
  if (!el) return;
  const s = el.querySelector('.node-status');
  s.textContent = text || '';
  s.classList.toggle('ok', !!ok);
}

/* ---------------- edges ---------------- */

function portPos(node, which) {
  const el = nodeEl(node.id);
  const w = el ? el.offsetWidth : 228;
  return which === 'out'
    ? { x: node.x + w, y: node.y + PORT_Y }
    : { x: node.x, y: node.y + PORT_Y };
}

function edgePath(x1, y1, x2, y2) {
  const dx = Math.max(44, Math.abs(x2 - x1) * 0.45);
  return 'M ' + x1 + ' ' + y1 + ' C ' + (x1 + dx) + ' ' + y1 + ', ' + (x2 - dx) + ' ' + y2 + ', ' + x2 + ' ' + y2;
}

function curveMid(x1, y1, x2, y2) {
  const dx = Math.max(44, Math.abs(x2 - x1) * 0.45);
  const t = 0.5, mt = 1 - t;
  const x = mt * mt * mt * x1 + 3 * mt * mt * t * (x1 + dx) + 3 * mt * t * t * (x2 - dx) + t * t * t * x2;
  const y = mt * mt * mt * y1 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y2;
  return { x, y };
}

function renderEdges() {
  edgesSvg.innerHTML = '';
  state.edges.forEach(edge => {
    const a = nodeById(edge.from), b = nodeById(edge.to);
    if (!a || !b) return;
    const p1 = portPos(a, 'out'), p2 = portPos(b, 'in');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'edge-group' + (edge.id === selectedEdgeId ? ' is-selected' : ''));
    g.dataset.edgeId = edge.id;
    const d = edgePath(p1.x, p1.y, p2.x, p2.y);
    g.innerHTML = '<path class="edge-hit" d="' + d + '"></path><path class="edge-path" d="' + d + '"></path>';
    if (edge.id === selectedEdgeId) {
      const m = curveMid(p1.x, p1.y, p2.x, p2.y);
      const x = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      x.setAttribute('class', 'edge-x');
      x.innerHTML = '<circle cx="' + m.x + '" cy="' + m.y + '" r="9"></circle><text x="' + m.x + '" y="' + (m.y + 4) + '">&times;</text>';
      x.addEventListener('pointerdown', (e) => { e.stopPropagation(); deleteEdge(edge.id); });
      g.appendChild(x);
    }
    g.querySelector('.edge-hit').addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      selectedEdgeId = edge.id;
      selectedNodeId = null;
      renderSelection();
      renderEdges();
    });
    edgesSvg.appendChild(g);
  });
}

function renderSelection() {
  nodesLayer.querySelectorAll('.node').forEach(el =>
    el.classList.toggle('is-selected', el.dataset.nodeId === selectedNodeId));
}

function selectNode(id) {
  selectedNodeId = id;
  selectedEdgeId = null;
  renderSelection();
  renderEdges();
}

/* ---------------- dragging nodes ---------------- */

function startNodeDrag(e, node, el) {
  if (e.button !== 0) return;
  const start = canvasPoint(e);
  const offX = start.x - node.x, offY = start.y - node.y;
  el.setPointerCapture(e.pointerId);
  function move(ev) {
    const p = canvasPoint(ev);
    node.x = Math.max(6, Math.min(p.x - offX, canvas.clientWidth - 60));
    node.y = Math.max(6, Math.min(p.y - offY, canvas.clientHeight - 50));
    el.style.left = node.x + 'px';
    el.style.top = node.y + 'px';
    renderEdges();
  }
  function up() {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    save(false);
  }
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
}

/* ---------------- connecting ---------------- */

function startConnect(e, fromNode) {
  if (e.button !== 0) return;
  const p1 = portPos(fromNode, 'out');
  const temp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  temp.setAttribute('class', 'edge-temp');
  edgesSvg.appendChild(temp);
  let targetPort = null;

  function move(ev) {
    const p = canvasPoint(ev);
    temp.setAttribute('d', edgePath(p1.x, p1.y, p.x, p.y));
    const under = document.elementFromPoint(ev.clientX, ev.clientY);
    const port = under && under.closest ? under.closest('.port-in') : null;
    if (targetPort && targetPort !== port) targetPort.classList.remove('is-target');
    targetPort = port;
    if (targetPort) targetPort.classList.add('is-target');
  }
  function up(ev) {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    temp.remove();
    if (targetPort) targetPort.classList.remove('is-target');
    const under = document.elementFromPoint(ev.clientX, ev.clientY);
    const portEl = under && under.closest ? under.closest('.port-in') : null;
    if (!portEl) return;
    const targetEl = portEl.closest('.node');
    const toNode = nodeById(targetEl.dataset.nodeId);
    if (!toNode || toNode.id === fromNode.id) return;
    if (state.edges.some(ed => ed.from === fromNode.id && ed.to === toNode.id)) {
      toast('Those two are already connected.');
      return;
    }
    state.edges.push({ id: uid('e'), from: fromNode.id, to: toNode.id });
    renderEdges();
    save(false);
  }
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
}

/* ---------------- add / delete ---------------- */

function addNode(type, x, y) {
  const node = { id: uid('n'), type, x: Math.round(x), y: Math.round(y) };
  if (type === 'agent') { node.model = 0; node.tools = [true, true, true, true]; }
  state.nodes.push(node);
  renderNode(node);
  renderEdges();
  selectNode(node.id);
  save(false);
  return node;
}

function deleteNode(id) {
  state.nodes = state.nodes.filter(n => n.id !== id);
  state.edges = state.edges.filter(ed => ed.from !== id && ed.to !== id);
  if (selectedNodeId === id) selectedNodeId = null;
  renderNodes();
  renderEdges();
  save(false);
}

function deleteEdge(id) {
  state.edges = state.edges.filter(ed => ed.id !== id);
  if (selectedEdgeId === id) selectedEdgeId = null;
  renderEdges();
  save(false);
}

/* ---------------- palette ---------------- */

function buildPalette() {
  PALETTE_GROUPS.forEach(group => {
    const host = document.getElementById(group.el);
    group.types.forEach(type => {
      const def = NODE_TYPES[type];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-item';
      btn.dataset.kind = def.kind;
      btn.innerHTML = '<span class="p-icon">' + def.icon + '</span><span>' + esc(def.title) +
        '<span class="p-sub">' + esc(def.paletteSub) + '</span></span>';
      btn.addEventListener('click', () => {
        if (paletteDragged) { paletteDragged = false; return; } // a drag just ended — not a click
        // click-to-add: drop it somewhere sensible, slightly staggered
        const n = state.nodes.length;
        addNode(type, 90 + (n % 4) * 36, 110 + (n % 5) * 44);
      });
      btn.addEventListener('pointerdown', (e) => startPaletteDrag(e, type, def.title));
      host.appendChild(btn);
    });
  });
}

let paletteDragged = false;
function startPaletteDrag(e, type, title) {
  if (e.button !== 0) return;
  const startX = e.clientX, startY = e.clientY;
  let ghost = null;
  function move(ev) {
    if (!ghost && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 7) {
      paletteDragged = true;
      ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.textContent = title;
      document.body.appendChild(ghost);
    }
    if (ghost) { ghost.style.left = (ev.clientX + 12) + 'px'; ghost.style.top = (ev.clientY + 10) + 'px'; }
  }
  function up(ev) {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    if (!ghost) return; // it was a click — the click handler adds it
    ghost.remove();
    const r = canvas.getBoundingClientRect();
    if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
      addNode(type, ev.clientX - r.left - 100, ev.clientY - r.top - 24);
    }
  }
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
}

/* ---------------- panel: tabs, crm, calendar ---------------- */

function switchTab(name) {
  document.querySelectorAll('.panel-tab').forEach(t => t.classList.toggle('is-active', t.dataset.tab === name));
  document.querySelectorAll('.panel-page').forEach(p => p.classList.toggle('is-active', p.dataset.page === name));
  const badge = { email: 'badgeEmail', crm: 'badgeCrm', calendar: 'badgeCal' }[name];
  if (badge) document.getElementById(badge).hidden = true;
}
document.querySelectorAll('.panel-tab').forEach(t =>
  t.addEventListener('click', () => switchTab(t.dataset.tab)));

function markBadge(name) {
  const map = { email: 'badgeEmail', crm: 'badgeCrm', calendar: 'badgeCal' };
  const tabActive = document.querySelector('.panel-tab[data-tab="' + name + '"]').classList.contains('is-active');
  if (!tabActive && map[name]) document.getElementById(map[name]).hidden = false;
}

function renderCRM(highlightName) {
  const body = document.getElementById('crmBody');
  body.innerHTML = '';
  state.crm.forEach(row => {
    const tr = document.createElement('tr');
    if (highlightName && row.name === highlightName) tr.className = 'is-new';
    tr.innerHTML = '<td class="c-name">' + esc(row.name) + '</td><td>' + esc(row.service) + '</td>' +
      '<td class="c-score">' + row.score + '</td><td class="c-status">' + esc(row.status) + '</td>';
    body.appendChild(tr);
  });
  document.getElementById('crmCount').textContent = state.crm.length + ' leads';
}

function renderCal(highlightLabel) {
  const grid = document.getElementById('calGrid');
  grid.innerHTML = '';
  WEEK_DAYS.forEach(day => {
    const col = document.createElement('div');
    col.className = 'cal-day';
    let html = '<div class="cal-day-name">' + day.slice(0, 3) + '</div>';
    state.cal.filter(b => b.day === day).forEach(b => {
      const cls = 'cal-block' + (highlightLabel && b.label === highlightLabel ? ' is-new' : '') + (b.tentative ? ' tentative' : '');
      html += '<div class="' + cls + '"><span class="cb-time">' + esc(b.time) + '</span>' + esc(b.label) + '</div>';
    });
    col.innerHTML = html;
    grid.appendChild(col);
  });
}

/* ---------------- misc chrome ---------------- */

let toastTimer = null;
function toast(msg) {
  const t = document.getElementById('canvasToast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}

function updateRuns() {
  document.getElementById('runsCount').textContent = state.runs + (state.runs === 1 ? ' run' : ' runs');
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.target === canvas || e.target === edgesSvg || e.target === nodesLayer) {
    selectedNodeId = null;
    selectedEdgeId = null;
    renderSelection();
    renderEdges();
  }
});

document.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (selectedEdgeId) { deleteEdge(selectedEdgeId); e.preventDefault(); }
    else if (selectedNodeId) { deleteNode(selectedNodeId); e.preventDefault(); }
  }
});

document.getElementById('saveBtn').addEventListener('click', () => save(true));
document.getElementById('workflowName').addEventListener('input', (e) => {
  state.name = e.target.value;
  document.title = 'Relay — ' + (state.name || 'Untitled workflow');
  save(false);
});
document.getElementById('resetBtn').addEventListener('click', () => {
  localStorage.removeItem(STORE_KEY);
  state = defaultState();
  selectedNodeId = null; selectedEdgeId = null;
  document.getElementById('workflowName').value = state.name;
  renderAll();
  if (window.RelayRun) window.RelayRun.reset();
  toast('Back to the starter workflow.');
});

function renderAll() {
  document.getElementById('workflowName').value = state.name;
  document.title = 'Relay — ' + (state.name || 'Untitled workflow');
  renderNodes();
  renderEdges();
  renderCRM();
  renderCal();
  updateRuns();
}

buildPalette();
renderAll();

window.Relay = {
  get state() { return state; },
  hadSavedState,
  save, toast, switchTab, markBadge,
  renderCRM, renderCal, renderEdges, updateRuns,
  nodeById, nodeEl, setNodeStatus, refreshNodeBody
};
