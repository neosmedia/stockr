# Stockr design brief

Rules and patterns for anyone designing or building in Stockr. The tokens live in `src/styles/tokens.css` and `src/styles/app.css`. The artboards (Stockr design artboards) show every pattern. When the code and this brief disagree, fix the code, then update this file.

## 1. What Stockr is

A 24-hour, all-markets trading terminal. Think Bloomberg Terminal crossed with Google Finance and CNN about companies. Research, due diligence, compare, forecasts, company profiles, buy and sell, a social layer (@mentions, follows, copy trades) and a weekly and quarterly paper-trading challenge. Revenue is ads, featured showcase and Stockr Premium.

Product name is **Stockr**. The wordmark is **Stockrr**, with the last "r" in grey `#8a8a8a`. Domain is stockrr.ai.

## 2. Principles

1. **Black and white first.** Color is rare, so when it appears it means something.
2. **Go big, embrace black.** Big tight headlines, pure black for hero panels and primary buttons.
3. **Color means something.** Green and red only mean price direction. Blue is information and links. Hues on tiles mean a category (see section 5), never decoration.
4. **Numbers are data.** Every number is set in mono with tabular figures (section 4).
5. **Calm, not kiddy.** Gamification (gems, streaks, leagues, wheel) uses restrained shapes and deep tints. No cartoon gems, no confetti by default, no exclamation marks.
6. **One source for each thing.** One gem icon, one Premium mark, one flame, one loader. Change it in one place.
7. **Light and dark are equal.** Design both together. Never ship a color that has only one value.
8. **Accessible by default.** Text 4.5:1 (large text 3:1), visible focus everywhere, 44px touch targets on mobile, color never the only signal.

References: Uber Base Web (type, color, grid, motion, content), the Figma sticker sheet for the chat panel, the hand sketch for the left sidebar, and the Base landing tiles (deep tint background, bright outlined glyph) for tinted tiles.

## 3. Layout

- 4px grid. Spacing steps 4, 8, 12, 16, 20, 24, 32, 48.
- Left sidebar navigation (Home, Markets, Terminal, Watchlist, Portfolio, favorites, Trending, Hub). Top bar holds the market chip, balance and gem chip, Ask SI, search, Premium crown, rewards, notifications and theme.
- Home has two views, Dashboard and Chat. The switch sits in the same centered position on both.
- Page content max width follows the existing shell. Cards are never nested more than one level.
- Mobile: bottom tab bar, no horizontal page overflow from 320 to 430px wide.

## 4. Type

- **DM Sans** for UI and headlines. **Roboto Mono** for numbers. Sentence case everywhere.
- Headlines big and tight. Body 14 to 16px. Labels 12 to 13px.
- Numbers: add `className="num"` (or `mono`). Weight 500, tabular figures, letter spacing -0.01em. Exception: anything 28px or larger (`.jumbo`) stays DM Sans because it reads as a headline.
- Mixed text stays DM Sans. Put a number alone in a `<span className="num">` if it needs to stand out.

## 5. Color

Neutrals: mono100 to mono1000. Light page #FFF with raised #F6F6F6 and #F0F0F0. Dark page #111 with raised #1B1B1B and #282828. Borders #DEDEDE light, #2E2E2E dark.

Seven hues, each with light, mid and dark steps, plus text and tint derivatives so small text passes 4.5:1:

| Hue | Mid | Used for |
|---|---|---|
| Green | #53AD68 | Price up, brand loader, Green league, positive states |
| Red | #E95C41 | Price down, destructive, errors |
| Blue | #689EF4 | Information, links, Season winners |
| Orange | #C77B30 | Warnings, Human tallies, Bronze league |
| Purple | #8B4FD6 | AI, Iridium league, referrals |
| Yellow | #A28E2D | Year winners, gold accents |
| Fuchsia | #D63FA8 | Gems only |

Semantic variables (`--bg --bg2 --bg3 --line --fg --fg2 --fg3 --pos --neg --info --amb`) switch by theme. Use them, not raw hex, in components.

### Tinted tiles (the house style for category color)

Taken from the Base landing tiles: a deep tint of the hue as the background, a lighter outline, a mid-tone fill inside. Built from one variable, `--ac`, so it adapts to both themes:

- Background `--tb`: the hue at 13% over the page color.
- Icon tile `--tn`: the hue at 22% over the page color.
- Outline `--tl`: the hue mixed 24% toward the text color (lighter in dark mode, darker in light mode).
- Fill `--tf`: the hue at 62% over the page color.
- Card edge: 1px inset ring of the hue at 26%.

Used by: winner tally tiles (Human orange, AI purple), Weekly winners (lime green), Season winners (blue), Year winners (gold), `.tile.*` icon tiles, empty states. Always define both themes. Never put color on text alone.

## 6. Shape and elevation

Radius: cards 12 to 16, modals 20, tiles 14 to 18, inputs 8, buttons and chips pill. Soft wide shadows for overlays only (`--sh-1..3`). Cards lift only when clickable. Borders 1px.

## 7. Components

- **Buttons:** pill. Heights 26, 32, 40, 44. Primary is black on white (inverted in dark). Buy is green, Sell is red. Disabled buttons keep their shape, dim to 50% and show the reason in a tooltip.
- **Cards:** 1px border, 20px padding. **Inputs:** 1px border, 3px focus ring.
- **Modal:** 20px radius, scale up from 98%, scrim fades. Title is sentence-style but product names are capitalized (Gem Shop).
- **Toast:** centered at the bottom, inverted colors, 2.6 seconds, never blocks clicks.
- **Loader:** the three-dot Stockr loader, brand green. Busy buttons keep their width and say what is in progress ("Sending…").
- **Countdown:** segmented boxes (days, hrs, min, sec) with a progress bar and a caption. Amber in the final hour. `role="timer"` with a spoken label.
- **Charts:** green, blue, purple, orange, grey in order. A color-blind palette swaps green and red for blue and orange.

## 8. Gamification

- **Gems:** one icon, `GemArt`, in fuchsia. Swap it in one place (`GEM_IMG` overrides it with an image). The gem icon sits to the right of the amount on buttons and never replaces the word "gems" in body text.
- **Gem Shop:** small modal, 3x2 grid of tiles. Each tile shows paper cash, then a button with the gem cost and icon. Tiers: $500/10, $1,000/20, $2,000/30, $2,250/40, $3,000/50, $6,500/100. Tiles you cannot afford dim as a whole and the button is disabled. Opens from the top-bar gem chip, the account menu, the Gems card, the trade ticket when cash is short, help and the `GEMS` command. The Portfolio card is titled "Gems".
- **Streaks:** a flame (`StreakFlame`, orange #f2700c, tinted fill, same drawing style as the league badges). Shown beside every streak count.
- **Leagues:** shield badges. Green is a leaf with a stepped edge. Colors: Green #53AD68, Bronze #C77B30, Silver grey, Gold amber, Iridium purple, Diamond blue.
- **Premium:** never a diamond (that is a league and it is blue). Premium is a **gold-foil crown** (`PM_ICON='crown'`, variables `--pm-line --pm-text --pm-c1 --pm-c2 --pm-fg`). Gold only appears on Premium and on Year winners.
- **Seasons:** a season is a calendar quarter on New York time. Season 1 is Q1 2027. Weeks run Friday to Thursday and reset at midnight Pacific. Winners are announced at each weekly reset, each quarter end and the first week of January (year in review).
- **Winner art:** charts on winner cards and the hero show the real leaders' return curves, never a fixed example.

## 9. Motion

Durations 120 (hover), 200 (overlays), 320 (page blocks). Pages rise in a short stagger, once. Motion answers an action. Nothing loops except loaders. Reduced motion and the Settings toggle turn all of it off.

## 10. Writing

Active voice, plain verbs, the same name for an action through the whole flow. Errors say what happened and how to fix it. No exclamation marks. Play money is always called paper cash or play money and never shown as real money. Every data page says data is illustrative until a live feed is connected.

## 11. Checklist before merging a UI change

1. Light and dark both checked.
2. Mobile 390px and 320px: no horizontal overflow.
3. Numbers are mono. Colors come from variables.
4. Focus visible, contrast passes, touch targets 44px on mobile.
5. Any new icon or mark is defined once and reused.
6. Artboard and this brief updated if a pattern changed.
