# Relay — design notes

Written before the rebuild, per the research method (subject → idea → rules → build).
Research: `~/workspace/research_notes/design-mastery-20261201/report.md` + `direction-relay.md`.

## The one job

A visitor arriving from a portfolio link must see — within seconds, without
pressing anything — one real lead get read, scored, and answered, and then be
able to take the tool over and run the next one themselves.

## Subject inventory (facts only this product has)

- A relay is a switch: one signal in, work routed out. The name is the metaphor.
- The verbs are the product's own: a lead **arrives**, the agent **reads** it,
  **decides** (score /100, intent, extracted fields), then **acts** (draft
  email, CRM row, diary slot, team summary).
- Three real sample leads with texture: Sarah Mitchell (kitchen remodel,
  $18–25k, wants a Thursday call, scores 86), David Okafor (urgent leak,
  Friday visit, 92), Priya Nair (deck, prefers email, names no day — gets a
  tentative Tuesday follow-up, 64).
- The run log tells the truth, including what was *not* connected and so
  never happened.
- The customer is a small remodeling firm (Harland & Sons) whose follow-up
  used to wait until morning.

## Idea sentence

**On this page, one lead's journey through the switchboard becomes the whole
story — you watch it arrive, get read, scored, and answered, in four acts.**

Competitor-swap test: put Zapier or Make in front of it. They show canvas
screenshots and feature grids; "watch one real lead handled end to end, in the
open, with its actual email and diary entry" is not a sentence their pages can
make true. Passes.

## Structure (sections in order)

1. **Brand header** — wordmark, one sentence ("Relay reads the lead so you
   don't have to."), and the four acts as anchor links. Slim; the tool is the
   hero, not a headline about the tool.
2. **The tool, full-bleed** — palette / canvas / panel, unframed (instruments
   don't sit in browser mockups). An **act rail** under the top bar lights the
   current act as a run travels: Arrive → Read → Decide → Act.
3. **The four acts** — one section per verb, each pairing one line of claim
   with the real artefact that act produces, shown in full:
   - *Arrive* — the lead's form submission, as a document.
   - *Read* — the fields the agent pulled out, as a ruled table.
   - *Decide* — the score, set large; the intent; what was weighed.
   - *Act* — the drafted email on **paper** (the one light section — the
     customer's world inside the machine's), the CRM as a ruled table, the
     week diary as a ruled grid.
4. **The log** — the run transcript, unedited, including the honest lines
   about anything not connected.
5. **Footer** — wordmark, one line, back-to-the-tool link.

The act documents show the starter lead (Sarah Mitchell) exactly as the engine
produces her, and re-fill with the latest run's real outputs every time a run
finishes. Nothing down the page is a screenshot or a mock-up.

## Palette — "switchboard"

| Token | Value | Role |
|---|---|---|
| `--bg` | `#101012` | flat ink ground |
| `--panel` | `#151517` | rails and panel |
| `--node` | `#1c1c20` | blocks on the canvas |
| `--text` | `#ece9e2` | ink |
| `--amber` | `#EDB54F` | **signal only** (rule below) |
| `--green` | `#57b981` | done / sent states |
| `--paper` | `#f5f1e8` | the email document only |

**The signal rule: amber never decorates. It appears only where signal is
moving or has landed** — the flowing wire, the running node's pulse, the
agent thinking, the score (the decision itself), the Run button (the switch
that sends the signal), a new CRM score, a new diary block, a tab badge
announcing new work product, the port you are about to connect. Everything
else that used amber before (tab underlines, brand mark, palette icons,
selection outlines, summary-card border, focus rings) goes neutral. That rule
is what makes the dark an instrument instead of a "developer tool" default.

## Type

Chosen by procedure, not by list: the act headline ("A lead comes in. Relay
reads it.") was set in Archivo Expanded, Archivo, Spline Sans and Space
Grotesk and inspected. **Archivo Expanded** (600, tracking −0.03em, sentence
case) has the nameplate/switchboard character; Space Grotesk read as startup,
Spline as friendly software.

- Display + wordmark + act headings: **Archivo**, `font-stretch: 125%`,
  `clamp(2.75rem, 6vw, 5.5rem)` for act headings.
- Everything else (tool chrome, body): **Archivo**, normal width.
- **IBM Plex Mono only where the data is real** — scores, log lines, times,
  field values, the runs counter. Never as decoration.
- Instrument Sans is retired (reflex-listed, no character at any size).

## Motion — the run is the choreography

- The one heavy moment: **the choreographed first run.** For a first-time
  visitor (no saved workflow), once the tool is on screen Relay runs itself —
  Sarah's lead lands, the wire draws, the analysis resolves, the outputs
  land. The act rail tracks it. **Skippable:** a Skip chip collapses the
  remaining waits and settles the run instantly. Any earlier interaction
  cancels the auto-run before it starts. Returning visitors (saved workflow)
  keep press-to-run — their graph is theirs.
- **Reduced motion:** the same real run, settled instantly (waits collapse,
  CSS animation off) — a completed state, not a missing one.
- Outputs land with 160–220ms ease-out settles. UI transitions <300ms on
  `cubic-bezier(0.23,1,0.32,1)`; press = scale(0.97).
- **No scroll animations anywhere.** The acts are documents; documents don't
  float in. No fade-up recipe — that was the old portfolio's tell, and
  Parkview's new stillness is not copied either: this page moves because the
  product moves.

## Two deliberate changes to the tool itself

- The starter workflow gains the **Book calendar slot** block (agent →
  calendar), so the diary — one of the four acts' artefacts — exists in the
  first run. Starter graph: 5 blocks, 4 wires. Saved workflows in visitors'
  browsers are untouched.
- Starter block positions tighten so the whole graph fits a 1440px window
  without the panel clipping the action blocks.

## Refusals

No stock imagery, no illustrations, no gradient mesh, no chatbot bubbles, no
feature-card grid, no invented numbers or testimonials. The only numbers on
the page come out of the engine.

## Verification standard

Real-browser checks, before calling it done: drag a block, wire two blocks
port-to-port, duplicate + self connections rejected, delete a wire, reload
persistence, all three leads run end-to-end (Priya's tentative slot included),
re-run refreshes rather than duplicates the CRM row, the auto-run completes
untouched for a fresh visitor, reduced-motion settles, and the act documents
match the tool's outputs word for word. Then the same against the live URL.
