/* Run engine: walks a sample lead through whatever graph is on the canvas,
   in connection order, and produces the real outputs — draft, CRM row, diary slot. */

(function () {
  const R = window.Relay;
  /* The presentation layer can ask the run to settle instantly
     (Skip intro, or a visitor who prefers reduced motion). */
  const sleep = ms => new Promise(r => setTimeout(r, window.__relayFast ? 30 : ms));
  let running = false;

  /* Tell the page which act of the run we're in (the act rail + documents
     live in present.js; this stays a no-op without it). */
  function act(name) {
    if (window.RelayActs) window.RelayActs.set(name);
  }

  const logEl = document.getElementById('runLog');
  const runBtn = document.getElementById('runBtn');

  function now() {
    return new Date().toLocaleTimeString('en-GB', { hour12: false });
  }

  function log(html, cls) {
    const empty = document.getElementById('logEmpty');
    if (empty) empty.remove();
    const div = document.createElement('div');
    div.className = 'log-entry' + (cls ? ' ' + cls : '');
    div.innerHTML = '<span class="log-time">' + now() + '</span><span class="log-text">' + html + '</span>';
    logEl.appendChild(div);
    logEl.parentElement.scrollTop = logEl.parentElement.scrollHeight;
    return div;
  }

  function logSummaryCard(lead) {
    const card = document.createElement('div');
    card.className = 'log-summary-card';
    card.innerHTML = '<div class="sc-head">SENT TO #NEW-LEADS · ' + now() + '</div>' + summaryText(lead);
    logEl.appendChild(card);
    logEl.parentElement.scrollTop = logEl.parentElement.scrollHeight;
  }

  function edgeEl(edgeId) {
    return document.querySelector('#edgesSvg [data-edge-id="' + edgeId + '"]');
  }

  async function flowEdge(edge) {
    const g = edgeEl(edge.id);
    if (!g) return;
    g.classList.add('is-flowing');
    await sleep(620);
    g.classList.remove('is-flowing');
    g.classList.add('is-done');
  }

  function setRuntime(nodeId, html) {
    const el = R.nodeEl(nodeId);
    if (!el) return;
    el.querySelector('.node-runtime').innerHTML = html;
    R.refreshNodeBody(el);
    R.renderEdges(); // node height may have changed
  }

  function markNode(nodeId, mode) {
    const el = R.nodeEl(nodeId);
    if (!el) return;
    el.classList.toggle('is-running', mode === 'running');
    el.classList.toggle('is-done', mode === 'done');
    if (mode === 'running') R.setNodeStatus(nodeId, 'working…', false);
    if (mode === 'done') R.setNodeStatus(nodeId, 'done', true);
    if (mode === 'clear') { el.classList.remove('is-running', 'is-done'); R.setNodeStatus(nodeId, '', false); }
  }

  function executionOrder(trigger) {
    const st = R.state;
    const order = [trigger];
    const seen = new Set([trigger.id]);
    const queue = [trigger];
    while (queue.length) {
      const cur = queue.shift();
      st.edges.filter(e => e.from === cur.id).forEach(e => {
        const next = R.nodeById(e.to);
        if (next && !seen.has(next.id)) { seen.add(next.id); order.push(next); queue.push(next); }
      });
    }
    return order;
  }

  function edgeBetween(fromId, toId) {
    return R.state.edges.find(e => e.from === fromId && e.to === toId);
  }

  /* ---------- per-action outputs ---------- */

  async function runEmail(node, lead) {
    await sleep(1150);
    const draft = draftEmail(lead);
    document.getElementById('emailEmpty').hidden = true;
    const art = document.getElementById('emailDraft');
    art.hidden = false;
    document.getElementById('draftTo').textContent = draft.to;
    document.getElementById('draftSubject').textContent = draft.subject;
    document.getElementById('draftBody').textContent = draft.body;
    const status = document.getElementById('draftStatus');
    status.textContent = 'Draft — waiting in the office inbox';
    status.classList.remove('sent');
    R.markBadge('email');
    setRuntime(node.id, '<p style="margin:0;font-size:12px;color:var(--muted)">Draft written and saved to the office inbox — see the <b style="color:var(--text)">Email</b> tab.</p>');
    log('Reply drafted to <b>' + lead.email + '</b> — "' + draft.subject + '". Sitting in the office inbox, ready to send.');
  }

  async function runCrm(node, lead) {
    await sleep(850);
    const st = R.state;
    const existing = st.crm.find(r => r.name === lead.name);
    if (existing) {
      existing.score = lead.score;
      existing.status = 'New';
      log('<b>' + lead.name + '</b> is already in the CRM — score refreshed to ' + lead.score + '.');
    } else {
      st.crm.unshift({ name: lead.name, service: lead.service, score: lead.score, status: 'New' });
      log('Added to the CRM — <b>' + lead.name + '</b>, ' + lead.service.toLowerCase() + ', score ' + lead.score + ', status New.');
    }
    R.renderCRM(lead.name);
    R.markBadge('crm');
    setRuntime(node.id, '<p style="margin:0;font-size:12px;color:var(--muted)">Row added to the leads table with the score attached.</p>');
  }

  async function runCalendar(node, lead) {
    await sleep(850);
    const st = R.state;
    if (lead.slotDay) {
      const label = 'Call — ' + lead.name;
      if (st.cal.some(b => b.label === label)) {
        log('The ' + lead.slotDay + ' call with <b>' + lead.name + '</b> is already in the diary.');
      } else {
        st.cal.push({ day: lead.slotDay, time: lead.slotTime, label });
        log('Booked into the diary — <b>' + lead.slotDay + ' ' + lead.slotTime + '</b>, call with ' + lead.name + '.');
      }
      R.renderCal(label);
    } else {
      const label = 'Follow-up — ' + lead.name;
      if (!st.cal.some(b => b.label === label)) {
        st.cal.push({ day: lead.tentativeDay, time: lead.tentativeTime, label, tentative: true });
      }
      log(lead.firstName + ' didn\'t name a day — pencilled a follow-up for <b>' + lead.tentativeDay + ' ' + lead.tentativeTime + '</b> (marked tentative).');
      R.renderCal(label);
    }
    R.markBadge('calendar');
    setRuntime(node.id, '<p style="margin:0;font-size:12px;color:var(--muted)">In the office diary — see the <b style="color:var(--text)">Calendar</b> tab.</p>');
  }

  async function runSummary(node, lead) {
    await sleep(700);
    logSummaryCard(lead);
    log('Summary sent to the team channel (#new-leads).');
    setRuntime(node.id, '<p style="margin:0;font-size:12px;color:var(--muted)">Posted to #new-leads — it\'s at the bottom of the run log.</p>');
  }

  const ACTION_RUNNERS = {
    'action-email': runEmail,
    'action-crm': runCrm,
    'action-calendar': runCalendar,
    'action-summary': runSummary
  };

  /* ---------- the run itself ---------- */

  async function run() {
    if (running) return;
    const st = R.state;
    const trigger = st.nodes.find(n => n.type === 'trigger-form') || st.nodes.find(n => n.type.indexOf('trigger') === 0);
    if (!trigger) {
      R.toast('Add a trigger block first — a workflow needs a way to start.');
      return;
    }
    running = true;
    runBtn.disabled = true;
    runBtn.lastChild.textContent = ' Running…';

    // clear last run's marks
    st.nodes.forEach(n => { markNode(n.id, 'clear'); setRuntime(n.id, ''); });
    document.querySelectorAll('#edgesSvg .edge-group').forEach(g => g.classList.remove('is-flowing', 'is-done'));

    const lead = LEADS[st.leadIndex % LEADS.length];
    const order = executionOrder(trigger);
    const reached = new Set(order.map(n => n.id));

    log('Run #' + (st.runs + 1) + ' — a test lead is coming through the website form.', 'is-head');
    act('arrive');

    // 1 · trigger fires
    markNode(trigger.id, 'running');
    if (trigger.type === 'trigger-form') {
      setRuntime(trigger.id,
        '<div class="lead-card"><div class="lead-name">' + lead.name + '</div>' +
        '<div class="lead-meta">' + lead.email + ' · ' + lead.phone + '</div>' +
        '<div class="lead-msg">' + lead.message + '</div></div>');
    }
    log('Form sent on /contact — <b>' + lead.name + '</b>, asking about ' + lead.service.toLowerCase() + '.');
    await sleep(1000);
    markNode(trigger.id, 'done');

    // 2 · walk the graph
    for (let i = 1; i < order.length; i++) {
      const node = order[i];
      // flow along the edge from whichever reached node feeds this one
      const feed = order.slice(0, i).reverse().find(prev => edgeBetween(prev.id, node.id));
      if (feed) await flowEdge(edgeBetween(feed.id, node.id));
      markNode(node.id, 'running');

      if (node.type === 'agent') {
        act('read');
        setRuntime(node.id, '<div class="agent-thinking"><span class="think-dots"><span></span><span></span><span></span></span>Reading the message and the form fields…</div>');
        log('The agent is reading the message — what the job is, what it might be worth, how soon they want it.');
        await sleep(1600);
        const chips = lead.chips.map(c => '<span class="chip static">' + c[0] + ' · <b>' + c[1] + '</b></span>').join('');
        setRuntime(node.id,
          '<div class="analysis"><div class="analysis-top"><span class="score">' + lead.score + '<small>/100</small></span>' +
          '<span class="intent">' + lead.intent + '</span></div><div class="chips">' + chips + '</div></div>');
        log('Scored <b>' + lead.score + '/100</b> — ' + lead.intent.toLowerCase() + '. Budget: ' + lead.budget + '. Prefers: ' + lead.contactPref.toLowerCase() + '.');
        act('decide');
      } else if (ACTION_RUNNERS[node.type]) {
        act('act');
        await ACTION_RUNNERS[node.type](node, lead);
      } else {
        await sleep(600);
        log('<b>' + node.type + '</b> ran.');
      }
      markNode(node.id, 'done');
    }

    // anything on the canvas the lead never reached
    const skipped = st.nodes.filter(n => !reached.has(n.id) && n.type.indexOf('action') === 0);
    if (skipped.length) {
      log('Not connected, so the lead never reached: ' + skipped.map(n => '<b>' + NODE_TYPES[n.type].title + '</b>').join(', ') + '.');
    }

    st.runs += 1;
    st.leadIndex += 1;
    R.updateRuns();
    R.save(false);
    log('Run finished. The follow-up that used to wait until morning is already done.', 'is-done');
    if (window.RelayActs) window.RelayActs.finish(lead);

    running = false;
    runBtn.disabled = false;
    runBtn.lastChild.textContent = ' Run';
  }

  runBtn.addEventListener('click', run);

  document.getElementById('markSentBtn').addEventListener('click', () => {
    const status = document.getElementById('draftStatus');
    status.textContent = 'Sent — ' + now();
    status.classList.add('sent');
  });

  window.RelayRun = {
    run,
    reset() {
      logEl.innerHTML = '<div class="log-empty" id="logEmpty"><p>No runs yet.</p>' +
        '<p class="log-empty-sub">Press <strong>Run</strong> and a sample lead from the website form will work its way through the workflow.</p></div>';
      document.getElementById('emailDraft').hidden = true;
      document.getElementById('emailEmpty').hidden = false;
      ['badgeEmail', 'badgeCrm', 'badgeCal'].forEach(id => { document.getElementById(id).hidden = true; });
      if (window.RelayActs) window.RelayActs.reset();
    }
  };
})();
