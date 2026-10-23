# FCABL — “Courtside” redesign handoff

Courtside is the light, editorial redesign of the FCABL frontend. It covers **15 routes plus the
auth modal** at mobile (390 px) and desktop (1440 px), captured as 64 full-page screenshots.

The old build was dark, centered, and type-heavy. Courtside keeps the league's energy in the
photography and scores, then gets the chrome out of the way: a warm gray canvas, white cards,
tight display type, and one brand blue for action.

## Direction

- **Light editorial frame.** Warm gray canvas (`#F6F7F9`), white surfaces, hairline borders, and
  a single 1,120 px content grid with 20 px / 32 px gutters.
- **One system, every route.** Shared page headers, buttons, cards, modals, empty states, loaders,
  and success/error result pages instead of per-page styling.
- **Let the game lead.** A dark photographic hero anchors the home page; the rest of the site
  stays quiet, scannable, and content-first.
- **Mobile-first chrome.** Fixed bottom navigation with a More sheet, safe-area padding, and
  44 px minimum touch targets.
- **Accessible defaults.** Visible focus rings, reduced-motion support, labelled controls, and
  semantic headings throughout.

## Palette

Defined once in `frontend/src/index.css` and mirrored in `frontend/tailwind.config.js`.

| Token        | Hex       | Use                                             |
| ------------ | --------- | ----------------------------------------------- |
| Canvas       | `#F6F7F9` | Page background                                 |
| Surface      | `#FFFFFF` | Cards, bars, sheets, inputs                     |
| Ink          | `#101828` | Headings and primary text                       |
| Ink soft     | `#475467` | Body copy                                       |
| Ink muted    | `#667085` | Secondary copy and metadata                     |
| Brand        | `#1657D6` | Primary actions, links, active navigation       |
| Brand dark   | `#0F43AB` | Hover / pressed action state                    |
| Brand soft   | `#EAF0FF` | Selected states, badges, informational callouts |
| Accent       | `#E8962E` | Secondary CTA and small highlights              |
| Hairline     | `#E4E7EC` | Borders and dividers                            |
| Success      | `#067647` | Wins and positive payment state                 |
| Danger       | `#B42318` | Errors and destructive actions                  |

Neutrals do the layout work; brand blue is reserved for the one action that matters on a screen.
Orange is a supporting accent, not a second primary color.

## Typography

- **Display — Inter Tight**, weight 600, tracking `-0.025em` to `-0.035em`.
  `display-xl` is `clamp(2.4rem, 7vw, 4.6rem)` with `0.98` line-height for the home hero;
  `display-lg` and `display-md` step down from there.
- **Text — Inter**, 16 px / 1.5 base. Ledes are 17–18 px with 1.65 line-height; section eyebrows
  are 11 px uppercase with `0.09em` tracking.
- **Numerals — tabular** for scores, records, dates, and fee amounts.
- System fallbacks (`system-ui`, `-apple-system`, `Segoe UI`, sans-serif) keep the layout intact
  when Inter is not available.

## Mobile chrome

- Compact top bar with the league mark and account entry; primary navigation moves to a fixed
  four-item bottom bar: **Home · Schedule · Teams · More**.
- **More** opens a bottom sheet with the remaining routes, padded for
  `env(safe-area-inset-bottom)`.
- The bar is 60 px tall with 22 px icons, uses a translucent white surface plus a hairline, and
  marks the active item in brand blue.
- Page content reserves `76px + safe-area` at the bottom via `.mobile-nav-space` so the bar never
  covers the footer or a final CTA.
- Breakpoint: desktop navigation appears at 768 px; below that the bottom bar and sheet take over.
- `viewport-fit=cover` and `theme-color: #F6F7F9` keep the browser chrome consistent.

## Key page changes

| Area | What changed |
| --- | --- |
| Global shell | Rebuilt navbar and footer, new container/rhythm, unified buttons, cards, modals, toasts, and loading states. |
| Home | Dark photographic hero with display headline, stat strip, and an auto-advancing season-photo carousel; mission, league facts, sponsor band, support prompt, and registration CTA in distinct editorial sections. |
| Schedule | Page header plus segmented All / Scheduled / Completed control, team and date filters, result-colored game cards, inline stats, and a shared empty state. |
| Teams & team detail | Sortable standings with result coloring; roster, record, and per-game log on the detail page. |
| Support, Sponsors, Bylaws, Privacy | Consistent eyebrow/title/description page headers, narrow reading measure, and anchored on-page navigation for long documents. |
| Profile | Account summary, registration status, action-needed callout, and league-fee state organized into cards rather than one long form. |
| Admin | Operations surfaces for games, teams, users, and payments rebuilt on the same tokens and density scale. |
| Auth & payment | Shared auth modal and `ResultPage` tones (success, error, warning, info), each with one obvious next action. |
| Login modal | Same type, color, and control system as the rest of the site, with mobile-friendly sizing and clearer field hierarchy. |

## Screenshot gallery

Open **`docs/redesign/compare.html`** directly in a browser:

```bash
open docs/redesign/compare.html
```

It is a single dependency-free HTML file — no server, build step, or network access required.
Every image is referenced relatively from `docs/redesign/screenshots/`.

The gallery includes:

- Before/after pairs for all 16 captures, in **Mobile**, **Desktop**, and **Both** views.
- Route quick-jump chips and a palette/direction summary.
- A lightbox for the complete full-page capture: click any preview, then use **Esc**, the close
  button, or the backdrop to dismiss.
- Shareable view hashes: `compare.html#mobile`, `#desktop`, `#both`.

Assets follow a simple convention:

```
screenshots/before/<route>-<view>.png
screenshots/after/<route>-<view>.png
```

`<view>` is `mobile` or `desktop`; `<route>` is one of `home`, `schedule`, `teams`, `team-detail`,
`support`, `sponsors`, `bylaws`, `privacy`, `profile`, `admin`, `password-reset`, `verify-email`,
`payment-success`, `payment-cancel`, `payment-error`, `login-modal`.

Previews are intentionally cropped to the top of each capture; the lightbox shows the entire page.

If `file://` is restricted in your browser, serve the folder instead:

```bash
python3 -m http.server 8000 --directory docs/redesign
# http://localhost:8000/compare.html
```

## Verification

From the repository root:

```bash
# 64 captures: 16 subjects x 2 views x before/after
find docs/redesign/screenshots -name '*.png' | wc -l

# Every image referenced by the gallery must exist and be non-empty.
# No output means all 64 references resolve.
cd docs/redesign
grep -o 'screenshots/[a-z-]*/[a-z-]*\.png' compare.html | sort -u | while read -r f; do
  test -s "$f" || echo "missing: $f"
done

# Gallery sanity checks
grep -c 'class="pair"' compare.html        # 32 pair cards
grep -c 'class="route"' compare.html       # 16 route sections

# Application checks (docs change only, but useful before merge)
cd ../../frontend
npm run build
npm test
```
