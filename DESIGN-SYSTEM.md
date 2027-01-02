# Stocker design system v1

Reference: Uber Base (typography, color, grid, motion, content). Colors and component shapes follow the Base screenshots. Principles: go big, embrace black, 4px baseline, color means something.

## Color
Sampled from the Uber Base color page (screenshots, Dec 31). Seven hues (five sampled from Base, purple and gem blue added by us in the same light, mid and dark pattern). Mostly black and white; green and red only mean price direction.

| Hue | Light | Mid | Dark |
|---|---|---|---|
| Blue | #BFD7FB | #689EF4 | #194188 |
| Green | #88E094 | #53AD68 | #25552A |
| Yellow | #DEC64A | #A28E2D | #514512 |
| Orange | #F5BC8C | #C77B30 | #653610 |
| Red | #F2B0A0 | #E95C41 | #782213 |
| Purple | #D5BFF5 | #8B4FD6 | #3F1D70 |
| Gem blue | #A9C6F7 | #4A86EE | #12356E |

Derived steps (Stocker additions so small text passes 4.5:1 on white): green text `--green-t` #2E7D44, red text `--red-t` #B93A22, blue text `--blue-t` #2A62C9, orange text `--orange-t` #9A5A1B, purple text `--purple-t` #6B38B8, gem blue text `--gem-t` #1D4EA8. Tints for badges: `--green-bg` #E6F7E9, `--red-bg` #FBEAE6, `--blue-bg` #E8F0FD, `--orange-bg` #FDF0E3, `--purple-bg` #F1EAFC, `--gem-bg` #E6EEFC. Dark-mode tints: `--green-bgd` #17361D, `--red-bgd` #3F150C, `--blue-bgd` #12264B, `--orange-bgd` #2A1A0A, `--purple-bgd` #2A1850, `--gem-bgd` #12264B.

Neutrals: mono100 to mono1000 (#FFF #F7F7F7 #F0F0F0 #E5E5E5 #CCC #B3B3B3 #999 #666 #333 #000). Light borders #DEDEDE. Dark page #111111, raised #1B1B1B and #282828, borders #2E2E2E and #3A3A3A. Tiles use #FAFAFA on dark. Pure black is kept for hero panels and primary buttons.

| Semantic | Light | Dark |
|---|---|---|
| `--bg` `--bg2` `--bg3` | #FFF, #F6F6F6, #F0F0F0 | #111, #1B1B1B, #282828 |
| `--line` `--line2` | #DEDEDE, #CCC | #2E2E2E, #3A3A3A |
| `--fg` `--fg2` `--fg3` | #000, #333, #666 | #FFF, #CCC, #999 |
| `--pos` / `--posbg` | green-t / green-bg | green / green-bgd |
| `--neg` / `--negbg` | red-t / red-bg | red / red-bgd |
| `--info` / `--infobg` | blue-t / blue-bg | blue / blue-bgd |
| `--amb` (warning text) | orange-t | orange-l |
| `--brand` (loader, accents) | green #53AD68 | green #53AD68 |

Icon tiles (deep tint with a bright glyph, `.tile.red|blue|orange|purple|green|yellow`): red #29131E / #D23B20, blue #121C2F / #469398, orange #261810 / #B56D27, purple #21152E / #771EBF, green #152014 / #52691E, yellow #221C09 / #C9B13E.

Charts use green, blue, purple #8B4FD6, orange and grey in that order. The color-blind palette swaps green and red for blue and orange (Settings).

## Where the colors are used
- Tinted tiles (`.tile.red|orange|yellow|green|blue|purple|gem`, `.sm` for 40px): pale tint with a deep glyph in light mode, deep tint with a bright glyph in dark mode. Used on empty states (blue), file cards (blue), the play-money and challenge banners (green), Referrals (purple).
- League badges sit on a tint of their own color when shown large (`<LeagueBadge tile/>`). Green is a leaf with a stepped edge. League colors: Green #53AD68, Bronze #C77B30, Silver grey, Gold amber, Platinum silver gradient #F5F7FA to #7F8B9A, Diamond #4A86EE.
- Always give a tile a light and a dark value. Never put color on text alone.

## Shape and elevation (Base)
- Radius: cards 16, modals 20, tiles 16 to 40 depending on size, inputs 8, buttons and chips pill.
- Elevation is soft and wide: `--sh-1` 0 2 8, `--sh-2` 0 8 24, `--sh-3` 0 24 48. Cards only lift when clickable.
- Borders are 1px light grey. Focus on inputs is a 2px black border.
- Primary button hover goes graphite #2A2A2A (white in dark mode goes #E5E5E5), never transparent.
- Gems: the blue gem (`GemIco`) is a filled, faceted gem in the gem blue hue (`--gem`, light top facet `--gem-l`, dark facets `--gem-t`). It is the gems currency only; the outline gem stays Premium. Players earn 10 gems per league level-up. The count always shows (no flag can hide it) as the number first, then the gem icon: in a tag in the profile header, on the Gems card, and in the leaderboard Gems column. The number is mono, except the jumbo number on the Gems card.
- Red dot (`RedDot`, `.rdot`): 9px, `--red`, 2px ring in the surface color. Sits top right of its parent (`.has-dot`), on the sidebar Portfolio icon and profile avatar, and on the Claim button. Shows only when something needs doing: a reload to claim, or new gems. It clears when the thing is done or seen. The ready state pulses, and the pulse stops for reduced motion.
- Weekly reload card: a clock icon and a countdown ("Next sprint reload in 2d 4h 11m") while waiting. When the sprint turns over the tile turns blue with a gift icon and a primary Claim $5,000 button. The balance resets to $5,000 and does not carry over.
- Toast: centered at the bottom of the page, 64px above the footer. Inverted so it stands out: black with white text in light mode, white with dark text in dark mode. 16px radius, 14px text, a check in a small circle of the opposite color, large soft shadow (a 1px light ring in dark mode). Appears for 2.6 seconds with a short slide up, never blocks clicks (`pointer-events:none`) and is announced to screen readers (`role="status"`).
- Alerts (`Callout`, `.alertc`): one callout for every error, warning and success message. 16px radius, 1px tinted border, a tinted surface, a 40px rounded-square icon tile (10px radius) with a dark glyph, a 16px title in white, an optional 14px description in muted grey and an optional action button on the right (pill-ish, 12px radius, darker tint of the tone, 1px light border). Use `sm` (32px tile, 14px title) for one-line form errors. Tones in dark mode, the reference: error coral (surface #1F1413, border #3B1E19, tile #E5735F, button #A8524C), warning orange (surface #1F1810, border #402B12, tile #E8964A, button #9B6228), success green (surface #0F1A12, border #1C3824, tile #53AD68, button #2F7D45). Light mode keeps the same shapes on light tints (#FDEEEA, #FDF0E3, #E6F7E9) with a saturated tile and white glyph. Errors and warnings use the triangle with an exclamation mark, success uses a check. Role is `alert` for errors and warnings, `status` for success.
- Toasts follow the same tones in dark mode: success is green, warnings orange, errors coral, each with the 36px icon tile, white text and a 1px tinted border. League toasts keep their glow. In light mode toasts stay inverted (black with white text) for success and solid orange or red for warnings and errors.
- Selection card: 16px radius, 1px border, check mark top right when chosen.
- Dimensions: icon and label sit 8px apart inside 12px padding.

## Type
DM Sans for UI and headlines. Headlines go big and tight. Body 14 to 16px, labels 12 to 13px. Sentence case everywhere.

### Numbers are mono
Every number is set in Roboto Mono with tabular figures, so columns line up and values do not jitter when they update. This covers table cells, cards and stat tiles, form values and number inputs, counts, badges, chips (1M, 3M, 1Y), tickers, prices, percentages, ranks, SIDs, dates in numeric form, timestamps, codes and OTP boxes.
- Exception: jumbo numbers. Anything at 28px or larger (hero card figures, big stat numbers, the challenge prize) stays in DM Sans with tight tracking, because at that size the number is a headline.
- In code: add `className="num"` (or `mono`) where you can. The app also scans the page and tags any element whose text is only a number with `data-n`, and `data-n="j"` for jumbo ones, so dynamic values are covered too. Use the `.jumbo` class to force DM Sans.
- Mixed text (a sentence containing a number) stays DM Sans. Put the number alone in a `<span className="num">` if it needs to stand out.
- Weight 500, letter spacing -0.01em, no slashed zero.
- Deck: numbers use `<span class="n">`; `.big` figures and h1/h2 are exempt. Slide footers are mono.

## Space and shape
4px grid: `--sp-1..12` = 4, 8, 12, 16, 20, 24, 32, 48. Radius: `--r-sm` 8, `--r-md` 12 (cards), `--r-lg` 16, `--r-pill` (buttons, chips). Elevation `--sh-1..3` is used only for hover and overlays.

## Components
- Buttons: pill. Heights 26 (xs), 32 (sm), 40 (default), 44 (lg). Primary is black on white (inverted in dark). Buy is green, Sell is red. Min touch target on mobile 44px.
- Cards: 1px border, 12px radius, 20px padding. Lift on hover only when clickable (`role="button"`, `a.card`, `.card.click`).
- Inputs: 1px border, focus ring `0 0 0 3px` info at 22%.
- Chips, tables, modals and toasts follow the same tokens.
- Warnings are orange (`--amb` text, `--ambbg` fill, `--ambb` border): `.tag.warn`, `.hint.warn` (chip with a triangle icon) and `.toast.warn`. Use them for things that are temporary, not the person's fault, or not ready yet (rate limits, "coming soon", human check, rows needing attention). Errors the person must fix stay red (`.hint.bad`, `.tag.neg`). In code, `<Hint t={text}/>` picks the style from the wording (`isWarn`), and `<WarnIcon/>` is the triangle.

## Motion
Durations: `--dur-fast` 120ms (hover, press), `--dur-base` 200ms (overlays), `--dur-slow` 320ms (page blocks). Easing: `--ease` cubic-bezier(.2,0,0,1), `--ease-out` cubic-bezier(.16,1,.3,1).
- Pages rise in a short stagger, once.
- Modals scale up from 98%, scrims fade, toasts slide up.
- Motion answers an action. Nothing loops except loaders.
- `prefers-reduced-motion` and Settings > Reduce motion turn all of it off.

## Loading
- `<Loader s={16}/>`: the Stocker loader: three dots that form a triangle, glide into a row, hop in a wave and loop. Brand green by default, pulsing softly. Add `cls="mono"` to inherit the text color instead.
- `<Busy on={busy} label="Sending…">Continue</Busy>`: use inside any button. The button keeps its width, blocks repeat clicks and is disabled.
- `.shim`: shimmer text, used for the chat "Thinking" and "Orchestrating agents" states.
- `.skel`: skeleton blocks for content that has a known shape.
- `.loading-line`: loader plus a plain sentence for page-level waits.
- Label busy buttons with the action in progress ("Sending…", "Checking…", "Processing…") and the result in the toast ("Sent").

## Accessibility
Text contrast at least 4.5:1, large text 3:1. Visible focus on every control. Color never the only signal (arrows and signs on price moves). Loaders are `aria-hidden`; the text next to them is the status.

## Writing
Active voice, plain verbs, same name for an action through the whole flow. Errors say what happened and how to fix it. No exclamation marks.
- Feature switches: paper money, weekly reload, leagues, streaks, league webhooks and real funds each have a flag (see `SETUP-FLAGS.md`). When a flag is off, its UI is hidden entirely (no empty card or disabled badge) and its red dots go away. Settings, Trading has the Paper money switch and a prototype preview of every flag.
