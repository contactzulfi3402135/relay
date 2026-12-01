/* Relay — presentation layer.
   Owns the act rail (Arrive → Read → Decide → Act), the documents under the
   tool, and the choreographed first run. The engine (app.js / run.js) calls
   window.RelayActs as a run travels; everything here is presentation. */

(function () {
  const R = window.Relay;
  const ACTS = ['arrive', 'read', 'decide', 'act'];
  const steps = {};
  document.querySelectorAll('.act-step').forEach(s => { steps[s.dataset.act] = s; });

  const noteEl = document.getElementById('actRailNote');
  const skipBtn = document.getElementById('skipRun');
  const starterLogHTML = document.getElementById('docLog').innerHTML;

  /* ---------------- act rail ---------------- */

  function railSet(current) {
    const idx = ACTS.indexOf(current);
    ACTS.forEach((name, i) => {
      steps[name].classList.toggle('is-active', name === current);
      steps[name].classList.toggle('is-done', idx === -1 ? false : i < idx);
    });
  }
  function railDone() {
    ACTS.forEach(name => {
      steps[name].classList.remove('is-active');
      steps[name].classList.add('is-done');
    });
  }
  function railIdle() {
    ACTS.forEach(name => steps[name].classList.remove('is-active', 'is-done'));
  }

  /* ---------------- documents ---------------- */

  function setCaps(text) {
    document.querySelectorAll('[data-doc-cap]').forEach(el => { el.textContent = text; });
  }

  function renderLeadDocs(lead) {
    document.getElementById('docLeadName').textContent = lead.name;
    document.getElementById('docLeadMeta').textContent = lead.email + ' · ' + lead.phone;
    document.getElementById('docLeadMsg').textContent = lead.message;

    const rows = lead.chips.map(c =>
      '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>').join('') +
      '<div><dt>Intent</dt><dd>' + esc(lead.intent) + '</dd></div>';
    document.getElementById('docFields').innerHTML = rows;

    document.getElementById('docScore').textContent = lead.score;
    document.getElementById('docIntent').textContent = lead.intent;
    document.getElementById('docDecideRows').innerHTML =
      '<div><dt>Budget</dt><dd>' + esc(lead.budget) + '</dd></div>' +
      '<div><dt>Timeline</dt><dd>' + esc(lead.timeline) + '</dd></div>' +
      '<div><dt>Prefers</dt><dd>' + esc(lead.contactPref) + '</dd></div>';
  }

  function renderOutputDocs(lead) {
    /* Email — the tool's own draft, if the latest run actually wrote one. */
    const draft = draftEmail(lead);
    const toolDraft = document.getElementById('emailDraft');
    const toolSubject = document.getElementById('draftSubject').textContent;
    if (!toolDraft.hidden && toolSubject === draft.subject) {
      document.getElementById('docEmailTo').textContent = draft.to;
      document.getElementById('docEmailSubject').textContent = draft.subject;
      document.getElementById('docEmailBody').textContent = draft.body;
      const status = document.getElementById('docEmailStatus');
      status.textContent = document.getElementById('draftStatus').textContent;
      status.classList.toggle('sent', document.getElementById('draftStatus').classList.contains('sent'));
    } else {
      document.getElementById('docEmailTo').textContent = '—';
      document.getElementById('docEmailSubject').textContent = 'No draft from the latest run';
      document.getElementById('docEmailBody').textContent =
        'The latest run didn\'t draft a reply — the Draft email reply block isn\'t wired into the workflow right now. Connect it to the agent and run again.';
      document.getElementById('docEmailStatus').textContent = '';
    }

    /* CRM — the table as the run left it. */
    document.getElementById('docCrmBody').innerHTML = R.state.crm.map(row =>
      '<tr' + (row.name === lead.name ? ' class="is-new"' : '') + '>' +
      '<td class="c-name">' + esc(row.name) + '</td><td>' + esc(row.service) + '</td>' +
      '<td class="c-score">' + row.score + '</td><td class="c-status">' + esc(row.status) + '</td></tr>'
    ).join('');

    /* Diary — the week as it stands, the lead's block marked. */
    document.getElementById('docCalGrid').innerHTML = WEEK_DAYS.map(day => {
      let html = '<div class="cal-day"><div class="cal-day-name">' + day.slice(0, 3) + '</div>';
      R.state.cal.filter(b => b.day === day).forEach(b => {
        const isLeads = b.label.indexOf(lead.name) !== -1;
        html += '<div class="cal-block' + (isLeads ? ' is-new' : '') + (b.tentative ? ' tentative' : '') + '">' +
          '<span class="cb-time">' + esc(b.time) + '</span>' + esc(b.label) + '</div>';
      });
      return html + '</div>';
    }).join('');

    /* Log — the transcript, cloned from the tool. */
    const liveLog = document.getElementById('runLog');
    if (liveLog.querySelector('.log-entry')) {
      document.getElementById('docLog').innerHTML = liveLog.innerHTML;
    }
  }

  function renderStarterDocs() {
    const lead = LEADS[0];
    renderLeadDocs(lead);
    const draft = draftEmail(lead);
    document.getElementById('docEmailTo').textContent = draft.to;
    document.getElementById('docEmailSubject').textContent = draft.subject;
    document.getElementById('docEmailBody').textContent = draft.body;
    const status = document.getElementById('docEmailStatus');
    status.textContent = 'Draft — waiting in the office inbox';
    status.classList.remove('sent');
    document.getElementById('docCrmBody').innerHTML =
      '<tr class="is-new"><td class="c-name">' + lead.name + '</td><td>' + lead.service + '</td><td class="c-score">' + lead.score + '</td><td class="c-status">New</td></tr>' +
      SEED_CRM.map(row =>
        '<tr><td class="c-name">' + esc(row.name) + '</td><td>' + esc(row.service) + '</td>' +
        '<td class="c-score">' + row.score + '</td><td class="c-status">' + esc(row.status) + '</td></tr>').join('');
    document.getElementById('docCalGrid').innerHTML = WEEK_DAYS.map(day => {
      let html = '<div class="cal-day"><div class="cal-day-name">' + day.slice(0, 3) + '</div>';
      SEED_CAL.filter(b => b.day === day).forEach(b => {
        html += '<div class="cal-block"><span class="cb-time">' + esc(b.time) + '</span>' + esc(b.label) + '</div>';
      });
      if (day === lead.slotDay) {
        html += '<div class="cal-block is-new"><span class="cb-time">' + lead.slotTime + '</span>Call — ' + lead.name + '</div>';
      }
      return html + '</div>';
    }).join('');
    document.getElementById('docLog').innerHTML = starterLogHTML;
  }

  /* ---------------- the engine's callbacks ---------------- */

  let autoRunning = false;

  window.RelayActs = {
    set: railSet,
    finish(lead) {
      railDone();
      setCaps('Run #' + R.state.runs + ' · ' + lead.name);
      renderLeadDocs(lead);
      renderOutputDocs(lead);
      if (autoRunning) {
        autoRunning = false;
        skipBtn.hidden = true;
        noteEl.hidden = true;
      }
    },
    reset() {
      railIdle();
      setCaps('The starter run');
    }
  };

  /* ---------------- the choreographed first run ---------------- */

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) window.__relayFast = true;

  if (!R.hadSavedState) {
    let pending = true;   // auto-run still owed
    let timer = null;

    function cancelPending() {
      if (!pending) return;
      pending = false;
      if (timer) clearTimeout(timer);
      noteEl.hidden = true;
    }

    function startAutoRun() {
      if (!pending) return;
      pending = false;
      autoRunning = true;
      noteEl.hidden = false;
      if (!reduceMotion) skipBtn.hidden = false;
      window.RelayRun.run();
    }

    noteEl.hidden = false;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting && pending && !timer) {
          timer = setTimeout(startAutoRun, 900);
        }
      });
    }, { threshold: 0.3 });
    observer.observe(document.getElementById('tool'));

    /* Any touch before it starts means the visitor has taken over. */
    const tool = document.getElementById('tool');
    tool.addEventListener('pointerdown', cancelPending);
    tool.addEventListener('keydown', cancelPending);
    document.getElementById('runBtn').addEventListener('click', cancelPending);

    skipBtn.addEventListener('click', () => {
      window.__relayFast = true;
      skipBtn.hidden = true;
    });
  }
})();
