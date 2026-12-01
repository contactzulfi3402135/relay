/* Node catalogue: what each block is, how it reads in the palette and on the canvas. */

const ICONS = {
  form: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  doc: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  spark: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/></svg>',
  mail: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  crm: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.5" rx="8" ry="2.8"/><path d="M4 5.5V12c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8V5.5"/><path d="M4 12v6.5c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8V12"/></svg>',
  cal: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  send: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21 3-9.5 9.5M21 3l-6.8 18-2.7-8.5L3 9.8 21 3Z"/></svg>'
};

const NODE_TYPES = {
  'trigger-form': {
    kind: 'trigger',
    title: 'New lead form',
    sub: 'Website form · /contact',
    paletteSub: 'A form is sent on the site',
    icon: ICONS.form,
    hasIn: false, hasOut: true
  },
  'trigger-schedule': {
    kind: 'trigger',
    title: 'Schedule',
    sub: 'Weekdays · 9:00 AM',
    paletteSub: 'Runs on a timetable',
    icon: ICONS.clock,
    hasIn: false, hasOut: true
  },
  'trigger-doc': {
    kind: 'trigger',
    title: 'Document upload',
    sub: 'Reads the file, pulls the fields',
    paletteSub: 'A PDF or photo lands',
    icon: ICONS.doc,
    hasIn: false, hasOut: true
  },
  'agent': {
    kind: 'agent',
    title: 'AI Agent',
    sub: 'Reads, scores, decides the next step',
    paletteSub: 'Reads the lead, scores it, plans',
    icon: ICONS.spark,
    hasIn: true, hasOut: true
  },
  'action-email': {
    kind: 'action',
    title: 'Draft email reply',
    sub: 'To the lead, from the office inbox',
    paletteSub: 'Writes a reply in your voice',
    icon: ICONS.mail,
    hasIn: true, hasOut: true
  },
  'action-crm': {
    kind: 'action',
    title: 'Add to CRM',
    sub: 'New row in the leads table',
    paletteSub: 'Files the lead with its score',
    icon: ICONS.crm,
    hasIn: true, hasOut: true
  },
  'action-calendar': {
    kind: 'action',
    title: 'Book calendar slot',
    sub: 'Into the office diary',
    paletteSub: 'Puts the call in the diary',
    icon: ICONS.cal,
    hasIn: true, hasOut: true
  },
  'action-summary': {
    kind: 'action',
    title: 'Send summary',
    sub: 'Short note to the team channel',
    paletteSub: 'Pings the team with the gist',
    icon: ICONS.send,
    hasIn: true, hasOut: true
  }
};

const PALETTE_GROUPS = [
  { el: 'paletteTriggers', types: ['trigger-form', 'trigger-schedule', 'trigger-doc'] },
  { el: 'paletteAgent', types: ['agent'] },
  { el: 'paletteActions', types: ['action-email', 'action-crm', 'action-calendar', 'action-summary'] }
];

const AGENT_MODELS = ['Relay 1 — balanced', 'Relay 1 — careful', 'Relay 1 — quick'];
const AGENT_TOOLS = ['Score the lead', 'Pull out the details', 'Write the reply', 'Check the diary'];
