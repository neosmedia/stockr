# Stockr design system v1

Reference: Uber Base (typography, color, grid, motion, content). Principles: go big, embrace black, 4px baseline, color means something.

## Color
Mostly black and white. Green and red only mean price direction. Every token has a light and dark value in `styles/app.css`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` / `--fg` | #FFF / #000 | #000 / #FFF | Surface and text |
| `--bg2` `--bg3` | #F6F6F6 `#EEE` | #141414 `#222` | Raised surfaces, chips |
| `--line` `--line2` | #E2E2E2 `#CBCBCB` | #2C2C2C `#444` | Borders |
| `--fg2` `--fg3` | #4B4B4B `#6B6B6B` | #CBCBCB `#8F8F8F` | Secondary text |
| `--pos` / `--neg` | #06C167 / #C81700 | #1ED760 / #FF6A5C | Up / down, Buy / Sell |
| `--info` | #276EF1 | #6B9CFF | Links, focus |

Brand green scale (`--g50..--g900`): #E6F7EE, #C2EBD3, #8FDBB2, #5CCB91, #1ED760, #06C167, #04A257, #047A41, #05592F, #063A21. `--brand` is 500 in light and 400 in dark. Use it for the loader, focus accents and key highlights. 700 and darker for text on white.

Color-blind palette swaps green and red for blue and orange (Settings). High contrast mode darkens borders.

## Type
DM Sans for UI and headlines, JetBrains Mono for tickers, prices and codes. Headlines go big and tight. Body 14 to 16px, labels 12 to 13px. Sentence case everywhere.

## Space and shape
4px grid: `--sp-1..12` = 4, 8, 12, 16, 20, 24, 32, 48. Radius: `--r-sm` 8, `--r-md` 12 (cards), `--r-lg` 16, `--r-pill` (buttons, chips). Elevation `--sh-1..3` is used only for hover and overlays.

## Components
- Buttons: pill. Heights 26 (xs), 32 (sm), 40 (default), 44 (lg). Primary is black on white (inverted in dark). Buy is green, Sell is red. Min touch target on mobile 44px.
- Cards: 1px border, 12px radius, 20px padding. Lift on hover only when clickable (`role="button"`, `a.card`, `.card.click`).
- Inputs: 1px border, focus ring `0 0 0 3px` info at 22%.
- Chips, tables, modals and toasts follow the same tokens.

## Motion
Durations: `--dur-fast` 120ms (hover, press), `--dur-base` 200ms (overlays), `--dur-slow` 320ms (page blocks). Easing: `--ease` cubic-bezier(.2,0,0,1), `--ease-out` cubic-bezier(.16,1,.3,1).
- Pages rise in a short stagger, once.
- Modals scale up from 98%, scrims fade, toasts slide up.
- Motion answers an action. Nothing loops except loaders.
- `prefers-reduced-motion` and Settings > Reduce motion turn all of it off.

## Loading
- `<Loader s={16}/>`: the Stockr loader: three dots that form a triangle, glide into a row, hop in a wave and loop. Brand green by default, pulsing softly. Add `cls="mono"` to inherit the text color instead.
- `<Busy on={busy} label="Sending…">Continue</Busy>`: use inside any button. The button keeps its width, blocks repeat clicks and is disabled.
- `.shim`: shimmer text, used for the chat "Thinking" and "Orchestrating agents" states.
- `.skel`: skeleton blocks for content that has a known shape.
- `.loading-line`: loader plus a plain sentence for page-level waits.
- Label busy buttons with the action in progress ("Sending…", "Checking…", "Processing…") and the result in the toast ("Sent").

## Accessibility
Text contrast at least 4.5:1, large text 3:1. Visible focus on every control. Color never the only signal (arrows and signs on price moves). Loaders are `aria-hidden`; the text next to them is the status.

## Writing
Active voice, plain verbs, same name for an action through the whole flow. Errors say what happened and how to fix it. No exclamation marks.
