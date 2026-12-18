---
version: alpha
name: Ribbon Relief
description: "A daylight outdoor-movement style built around one sculptural object: every outing is a paper ribbon stood on its edge — the route in plan, altitude as its height — lit by a low morning sun on a chalk survey plinth. Amber-to-poppy for runs, aqua-to-cobalt for rides, lime-to-spruce for hikes. Tall condensed numerals in deep pine ink, monospaced map-legend labels, white cards with blue-tinted shadows under a pale sky wash."
colors:
  primary: "#0E2A26"
  accent: "#FF4A26"
  light:
    canvas: "#F4F5EF"
    sky: "#BFE1F6"
    sun-glow: "#FFF4D2"
    surface: "#FFFFFF"
    well: "#E9EDE6"
    hairline: "#DCE2DB"
    plinth-side: "#CBD6D2"
    ink: "#0E2A26"
    secondary: "#56696A"
    tertiary: "#97A6A4"
    shadow-tint: "#12356B"
    run-low: "#FFB534"
    run-high: "#FF4A26"
    ride-low: "#62CDF2"
    ride-high: "#2456E0"
    hike-low: "#C9DB4A"
    hike-high: "#1E7F57"
  dark:
    canvas: "#0B1614"
    sky: "#12303F"
    sun-glow: "#4A3A1C"
    surface: "#15231F"
    well: "#1E2E2A"
    hairline: "#2A3B36"
    plinth-side: "#1B2A27"
    ink: "#EEF3EC"
    secondary: "#9DB0AC"
    tertiary: "#647672"
    shadow-tint: "#000000"
    run-low: "#FFC04D"
    run-high: "#FF5C3A"
    ride-low: "#74D6F7"
    ride-high: "#4C78F2"
    hike-low: "#D3E35E"
    hike-high: "#35A274"
typography:
  hero-figure: { fontFamily: SF Pro Condensed, fontSize: 104px, fontWeight: 800, lineHeight: 1.0, letterSpacing: -3px }
  screen-title: { fontFamily: SF Pro Condensed, fontSize: 40px, fontWeight: 800, lineHeight: 1.05, letterSpacing: -0.8px }
  card-figure: { fontFamily: SF Pro Condensed, fontSize: 32px, fontWeight: 800, lineHeight: 1.0, letterSpacing: -0.6px }
  outing-name: { fontFamily: SF Pro Condensed, fontSize: 25px, fontWeight: 700, lineHeight: 1.1 }
  row-title: { fontFamily: SF Pro Condensed, fontSize: 20px, fontWeight: 700, lineHeight: 1.15 }
  metric: { fontFamily: SF Pro Condensed, fontSize: 19px, fontWeight: 700, lineHeight: 1.0 }
  legend: { fontFamily: SF Mono, fontSize: 10.5px, fontWeight: 600, lineHeight: 1.2, letterSpacing: 1.1px }
  data-mono: { fontFamily: SF Mono, fontSize: 11px, fontWeight: 500, lineHeight: 1.2 }
  body: { fontFamily: SF Pro, fontSize: 14px, fontWeight: 600, lineHeight: 1.3 }
  caption: { fontFamily: SF Pro, fontSize: 12.5px, fontWeight: 400, lineHeight: 1.3 }
  tab: { fontFamily: SF Mono, fontSize: 9px, fontWeight: 600, lineHeight: 1.0, letterSpacing: 0.6px }
rounded:
  flag: 10px
  tile: 20px
  strip: 22px
  card: 24px
  dock: 9999px
  pill: 9999px
  button: 9999px
spacing:
  margin: 18px
  title-margin: 22px
  card-padding: 16px
  card-gap: 12px
  hero-height: 384px
  circle-button: 42px
  dock-height: 66px
  start-button: 58px
  cta-height: 56px
---

# Design System: Ribbon Relief (iOS)

All dimensions are iOS points (front matter writes `px`; 1px = 1pt). Reference device: iPhone 17 Pro, 402pt wide.

## 1. Visual Theme & Atmosphere

Ribbon Relief treats an outing as an object you could pick up. The route is drawn in plan on a white, bearing-ticked **survey plinth**, then extruded straight up into a **ribbon** whose height at every step is the altitude there. A low sun sits top-right: ribbon faces turned toward it glow, faces turned away deepen, the top edge catches a pale highlight, and the whole strip throws one soft blue shadow across the plinth.

Everything else stays out of its way. The canvas is chalk (`#F4F5EF`) with a morning-sky wash (`#BFE1F6`) falling from the top and a cream sun bloom in the top-right corner. Cards are plain white with a blue-tinted shadow rather than a border. Type is confident and sporty: tall condensed numerals in deep pine ink, with tiny monospaced capitals acting as map legends.

## 2. Color Palette & Roles

### Ground
- **Chalk canvas** `#F4F5EF` — the page. Never pure white, never grey.
- **Sky wash** `#BFE1F6` → transparent, top 25–58% of the screen; stronger on Today (100%), quieter on list screens (62%).
- **Sun bloom** `#FFF4D2` radial, centred at 92% / 5%, radius 250pt.
- **Surface** `#FFFFFF` — cards, plinth top, dock, flags.
- **Well** `#E9EDE6` — bar tracks, icon wells, rest-day tiles.
- **Hairline** `#DCE2DB` 0.5pt — only inside cards.

### Ink
- **Pine** `#0E2A26` — all numerals, titles, the solid CTA, selected tab. 14.6:1 on chalk.
- **Secondary** `#56696A` — legends, units, captions (5.6:1 on white).
- **Tertiary** `#97A6A4` — inactive tabs, axis labels, metadata only.

### Movement ramps (always a low→high pair, never a flat fill)
| Movement | Low (valley) | High (summit) |
|---|---|---|
| Run | Amber `#FFB534` | Poppy `#FF4A26` |
| Ride | Aqua `#62CDF2` | Cobalt `#2456E0` |
| Hike | Lime `#C9DB4A` | Spruce `#1E7F57` |

The ramp maps to altitude (or effort) with a smoothstep. Poppy doubles as the single UI accent: the Start button, the hardest split, the saved bookmark. Shadows are always tinted `#12356B` at 7–20%, never neutral black.

## 3. Typography & Hierarchy

| Role | Font | Size | Weight | Tracking | Use |
|---|---|---|---|---|---|
| Hero figure | SF Pro Condensed | 104pt | Heavy | −3 | The one distance on Today |
| Screen title | SF Pro Condensed | 40pt | Heavy | −0.8 | Logbook, November |
| Card figure | SF Pro Condensed | 32 / 29 / 25pt | Heavy | −0.5 | Distances in rows, tiles, detail figures |
| Outing name | SF Pro Condensed | 25 / 21 / 20pt | Bold | 0 | Route names |
| Metric | SF Pro Condensed | 19 / 16pt | Bold | 0 | Ascent, time, pace, split pace |
| Legend | SF Mono | 10.5pt | Semibold | +1.1 | ALL-CAPS eyebrows, flag sublines |
| Data mono | SF Mono | 11pt | Medium | 0 | km ranges, elevation deltas, axis ticks |
| Body / Caption | SF Pro | 14 / 12.5pt | Semibold / Regular | 0 | Conditions strip, notes |
| Tab | SF Mono | 9pt | Semibold | +0.6 | Dock labels |

Units sit on the numeral's baseline at roughly a quarter of its size, in Secondary.

## 4. Component & Surface Craft

- **Survey plinth**: an isometric disc (pitch 0.42), white top with a faint white→`#F3F6F0` gradient, 13pt side wall shaded `#CBD6D2`→`#EEF2EC`→`#DDE5DF`, blurred blue contact shadow below. Three dotted survey rings (0.8pt, dash 1.5/4.5, Pine 10%) and 72 bearing ticks on the rim, every sixth one longer and darker; a mono `N` at the far edge.
- **Ribbon**: 200 wall segments painter-sorted back to front. Each is a vertical gradient from its lit ramp colour at the crest to the same colour mixed 46% toward white at the foot, so the strip seems to thin into light. Lighting: facing-sun segments lift up to 20% toward white, away-facing segments darken up to 24%. A 1.5pt pale crest line gives the paper its thickness; short white ticks mark each kilometre.
- **Shadow**: one flattened layer in `#12356B` at 17%, 2.5pt blur, clipped to the plinth top, skewed toward the viewer's left.
- **Flag**: a 1pt pine stem from a ringed white dot, carrying a white 10pt-radius label (condensed title, mono subline, a 5pt ramp pip). Trailheads use a dashed leader dropped off the front rim to a mono caption.
- **Cards**: white, 24pt continuous radius, 16pt padding, shadow `#12356B 7% / r16 / y8`. No borders.
- **Dock**: floating white capsule, 66pt tall, 18pt side margins; four mono-labelled tabs around a 58pt amber→poppy Start disc lifted 6pt with a poppy glow.
- **Primary CTA**: 56pt pine capsule, white condensed label; companion 56pt white disc with a poppy bookmark.

## 5. Layout, Spacing & Rhythm

- Card margin 18pt; titles and loose text sit at 22–24pt so they optically align with card content.
- Today: header 48pt → ribbon hero 384pt, edge to edge → 14pt of air → figure block → one conditions strip → dock. The hero owns half the screen and nothing overlaps it but its own flags.
- Lists: screen title, a 7-day strip, then 114pt outing rows at a 12pt gap; each row ends in a 118×92pt mini ribbon on a pale pad.
- Detail: the same ribbon (turned a few degrees) at 272pt, set 14pt below the header so the summit flag clears the title, a four-figure bar, then the ribbon *unrolled* into a flat profile with splits beneath.

## 6. Data, Media & Interactive States

- **Month in relief**: a 7×5 field of isometric prisms on a white slab — columns are weekdays, rows are weeks, height is the day's distance (a full day stands 150pt tall, so the field fills the air under the title), colour is the movement ramp. Rest days are flat well-coloured tiles; days outside the month are dashed outlines. The tallest day carries a flag.
- **Unrolled profile**: the ribbon flattened left-to-right from the trailhead, same ramp by altitude, fading to white at the base, white crest line, mono km ticks, a ringed dot on the summit.
- **Split bars**: 7pt capsules on a well track, pine by default; only the hardest split takes the run ramp and a poppy delta.
- **Week strip**: 9×40pt capsule tracks filled bottom-up with the day's ramp; today's date sits in a pine capsule.
- **Pressed**: scale 0.97, shadow radius halves. **Selected tab**: pine glyph and label; others tertiary. **Empty outing**: the bare plinth with its rings and a mono caption "NO TRACK YET".

## 7. Do's & Don'ts

**Do**
- Let one ribbon be the hero of a screen; give it air and keep text off the plinth.
- Colour by altitude or effort with a ramp, and keep the sun top-right on every lit object.
- Set every number in condensed heavy pine with its unit small on the baseline.
- Tint every shadow blue so surfaces feel lit by sky, not by a studio.

**Don't**
- Don't flatten the ribbon into a plain map polyline, or outline it in black.
- Don't use a ramp colour as a card background or body-text colour.
- Don't add borders, grey system grouped lists, or large navigation bars.
- Don't use poppy for more than one control per screen besides the Start disc.
