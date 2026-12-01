# Relay

Relay is a small automation builder for small businesses. You wire a workflow
on a canvas — a trigger, an AI agent, and the follow-up actions — and when
something happens (a lead form gets sent, a file lands, a timer fires), the
agent reads it, scores it, works out what it needs, and the actions do the
follow-up: draft the reply, file the lead in the CRM, put the call in the
diary, ping the team.

It started as the thing I kept rebuilding for clients by hand: the "new lead
sat in the inbox until morning" problem. This is that fix, as a product.

## What's in the demo

The starter workflow, **New lead follow-up**, is wired up and ready:

1. **New lead form** — a form on the website gets sent.
2. **AI Agent** — reads the message, scores the lead out of 100, pulls out the
   job, the budget, the timeline and how they want to be contacted.
3. **Draft email reply** — writes a proper reply from the lead's own words and
   leaves it in the office inbox as a draft.
4. **Add to CRM** — files the lead in the leads table with its score.

Press **Run** and a sample lead works its way through, step by step, in the
run log. There are three sample households on rotation, so run it a few
times. Two more actions sit in the palette if you want them: **Book calendar
slot** (puts the call in the diary on the day the lead asked for) and **Send
summary** (posts the gist to the team channel). Drag them on, connect them,
run it again.

Everything on the canvas is yours to rearrange: drag blocks around, drag from
a block's right-hand dot to another's left-hand dot to connect them, click a
connection to select it and delete it. **Save** keeps the workflow in the
browser, so it's still there when you come back.

## Running it

No build step, no dependencies. Serve the folder with anything static:

```
python3 -m http.server 8000
```

then open `http://localhost:8000`.

## How it's put together

- `index.html` — the app shell: top bar, palette, canvas, output panel.
- `css/styles.css` — the whole look. Dark, quiet, one accent colour.
- `js/nodes.js` — the block catalogue (triggers, the agent, actions).
- `js/leads.js` — the sample leads and the words the agent writes for them.
- `js/app.js` — canvas state, dragging, connecting, save/load.
- `js/run.js` — the run engine: walks the graph in connection order and
  produces the outputs.

## What's next

- More triggers (missed call, new review, invoice paid).
- Let the agent ask a clarifying question when a lead is missing the one
  detail that matters, instead of guessing.
- Real sending: connect the office inbox and CRM instead of the built-in
  ones, behind an "approve before it goes out" switch.
- Run history with the full trail of what the agent did and why.
