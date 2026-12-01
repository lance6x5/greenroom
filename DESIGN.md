# Design

Brief: a calm, precise stage manager in the room before you go on. It gives one instruction at a time,
in plain words, and stays out of the way. All the emphasis goes into the instruction line; everything else is quiet.

## Tokens

| Token | Hex | Role |
|---|---|---|
| `--ink` | `#14181F` | Text on paper; the instruction bar; the camera stage |
| `--paper` | `#F4F5F2` | Cool matte white for the page |
| `--graphite` | `#545D69` | Secondary text and hairline rules (6.1:1 on paper) |
| `--accent` | `#1D6B4C` | The one accent, a quiet green-room green: primary button (white text 6.4:1), pass, focus ring |
| `--hold` | `#9A5200` | Check (warn) state, always with a "!" (5.9:1 on white) |
| `--stop` | `#B3261E` | Fix (fail) and errors, always with a "×" (6.0:1 on paper) |

On the dark instruction bar and over the camera, status colors use lighter tints (`#8FE0B8`, `#FFC266`,
`#FF9A90`), each well above 4.5:1 on ink. Color is never the only signal: every state has an icon and a word.

## Type and shape

- System UI fonts only; no webfonts, so nothing is fetched. Measurements (dB) use the system mono stack with tabular figures.
- Square corners (2 px at most), 1 px hairline rules, ruled lists instead of cards. No gradients, no shadows.
- Every control is at least 44 px tall, has a visible label, and shows a 3 px focus ring.

## Layout

```
┌──────────────────────────────────────────┬───────────────┐
│ ┌──────────────────────────────────────┐ │ Devices       │
│ │ - - - - - - - - - - - - - - - - - - -│ │ [Camera   ▾]  │  ← dashed line a third from the top
│ │          ⌜      ⌝                    │ │ [Microphone▾] │  ← corner brackets round the face
│ │          ⌞      ⌟   (mirrored view)  │ │ Sound         │
│ └──────────────────────────────────────┘ │ [▮▮▮▮▮▯▯▯▯▯]  │  ← level meter with noise-floor tick
│  ✓  Move a little closer to the camera.  │ Say: "Testing…"│  ← one instruction, aria-live
│ [✓ Framing] [! Camera height] [✓ Light…] │ Preview       │  ← check row: icon + word
│ ✓ Ready for your call                    │ [Record 5 s]  │
└──────────────────────────────────────────┴───────────────┘
```

On narrow screens the side panel drops below the camera.
