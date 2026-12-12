# Design

Brief: backstage of an Art Deco theatre, a few minutes before curtain. A calm stage manager gives one cue at a
time, in plain words. Glamorous but quiet: the gold is for rules, headings and the lit bulbs; the words you
need to act on are set large in cream (or green ink) on a plain ground.

## Themes

The dark theme is the main look; the light one is used when the system asks for light. Both are designed,
not inverted. Every color is a custom property in `src/ui/styles.css`, and `tests/unit/contrast.test.js`
checks the pairs below in both themes.

| Token | Dark | Light | Role |
|---|---|---|---|
| `--bg` | `#0A1D16` | `#F3EBD8` | Page, with faint velvet pinstripes |
| `--surface` | `#0F3B2E` theatre green | `#FBF6EA` programme paper | Programme sheet, call board, curtain-call panel |
| `--ink` | `#F3E9D2` cream | `#0F3B2E` green ink | Body text (10.3:1 and 11.6:1 on surface) |
| `--ink-muted` | `#CDBF9F` | `#46594F` | Secondary text (6.9:1 and 7.0:1) |
| `--gold` | `#E2B65A` marquee gold | `#7E5C12` gold ink | Headings, numbers, rules (6.6:1 and 5.7:1) |
| `--btn-bg` / `--btn-ink` | gold / `#14110A` | green / `#F8F0DC` | The primary button (9.9:1 and 11.0:1) |
| `--cue-bg` | `#050F0B` | `#0F3B2E` | The cue line under the mirror |
| `--pass` `--warn` `--fail` | `#9BE3B4` `#FFC266` `#FF9A90` | `#1D6B4C` `#9A5200` `#B3261E` | Status, always with an icon and a word |

The VU meter has a lamp-lit cream face (`#F2E6C4`) with dark ink in both themes, like the real thing.
The camera always sits on black. Over the video, guides are cream and the face brackets use the cue tints.

## Type

- Headings, the brand, act and stub numbers, the VU legend: **Limelight** (Art Deco display), 400.
- Everything else: **Figtree** 400, 600 and 700. Measurements (dB) use the system mono stack with tabular figures.
- Both are bundled in `fonts/` (see THIRD-PARTY-NOTICES.md); nothing is fetched. Fallbacks: Georgia-style
  serifs for Limelight, the system UI font for Figtree.

## Motifs

- **Marquee masthead:** the name in gold capitals over a static deco sunburst, with rows of bulbs along both edges.
- **Programme (start page):** a framed sheet with stepped corners; each check is an act (Act I to Act V);
  the privacy note is set like a note from the management.
- **Dressing-room mirror:** the camera in a lacquered frame ringed by 19 round bulbs. They light clockwise from
  the bottom left in proportion to the checks that pass (a "check" counts half), all of them when you're ready.
- **Cue line:** one instruction, large, between two gold rules, with a ringed icon.
- **Ticket stubs:** one per check, notched at both ends with a perforation. The state word sits in a stamp
  (dashed while waiting); on a pass the stamp lands, reading "Passed", and the stub tears a little.
- **VU meter:** needle, a red loud zone from −8 dB, a green mark for the noise floor and a peak lamp.
  The `role="meter"` element keeps its label and value text.
- **Curtain call:** when everything passes, velvet drapes part under a scalloped valance on "You're on".

## Shape and motion

- Square corners, 1 px gold rules, double rules (a border plus an inset outline) for framed panels. No cards with
  shadows, no gradients except the static sunburst, the velvet folds and the lit bulbs.
- Every control is at least 44 px tall, has a visible label, and shows a 3 px focus ring.
- Motion only marks a change: bulbs light in sequence (260 ms each, staggered), a new cue rises in (240 ms),
  a stamp lands (280 ms), the curtains part (1.1 s). With reduced motion everything lands at once.

## Layout

```
┌───────────── marquee: GREENROOM | A PRIVATE CHECK BEFORE YOUR CALL ─────────────┐
│ ┌─ ● ● ● ● ● ● ● ● ● ─┐                                     ┌ Devices ───────┐ │
│ ●  ┌───────────────┐  ●                                     │ [Camera   ▾]   │ │
│ ●  │ mirrored view │  ●   ← bulbs light as checks pass      │ [Microphone▾]  │ │
│ ●  └───────────────┘  ●                                     │ Sound          │ │
│ └─────────────────────┘                                     │  ╭─ VU ──╮     │ │
│ ══ ✓  Move a little closer to the camera. ══   ← the cue    │ Level  −21 dB  │ │
│ [No.1 Framing ✓PASSED] [No.2 …] … [No.5 Microphone]         │ Preview        │ │
│ ╔══ curtain call: You're on ══╗                             └────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────────┘
```

On narrow screens the call board drops below the mirror and the stubs sit two to a row.
