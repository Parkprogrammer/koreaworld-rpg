# KO-OP design principles

**UI/UX baseline 0.2**　[한국어](README.md)　[In-game HUD](#in-game-hud)　[Proposed CSS variables](tokens.css)

Home helps a player **decide what to do next**. PC Help helps a player **find the key for an action they already have in mind**. Start each new screen with a sentence describing the player's task. That task determines how much to show and what can be collapsed.

**Baseline** describes [markup](../index.html#L526), [shared styles](../src/ui/ui.css) and [behavior](../public/ui/menu.js) on `feat/refine-menu-home-and-pc-help`. **Proposal** marks guidance for other screens. Follow these principles for all UI/UX work, including new features. Items marked for review remain open. Major changes require [branch review and screenshots](../AGENTS.md#61-required-uiux-review).

## 1. Three ways to organize a screen

### Choosing an action on Home

![Menu Home in Korean with player status, a destination, three shortcuts, the current location and collapsed groups.](references/menu-home.png)

**Baseline**　Read down from player status to today's destination, search, map and phone shortcuts, then location and grouped features. Even with My Day closed, the player can see how many powers they have. View destination and Hide goal sit together with one emphasized action.

**Proposal**

- Show facts that affect a decision before the player expands a group. For a journey, show the fare and duration together.
- Reserve shortcuts for repeated actions. Three slots fit Home. Other screens may need fewer.
- Pair each group title with examples and a disclosure indicator. Expand across the row and scroll only as far as needed to reveal the group. Keep the player's place.
- Remove empty goal space. Keep a way to recover a goal the player chose to hide.

### Finding and comparing controls in PC Help

![First viewport of PC Help in Korean with a search field and three columns of actions paired with keys.](references/pc-help.png)

**Baseline**　Categories sit open below search. Actions align left and keys align right. Players can search by “map” or “M”. Narrow PC windows lose columns. Touch devices get collapsible categories and a keyboard switch.

**Proposal**

- Align the values people compare, such as keys in Help, prices in shops and arrival times in transit.
- Search category names, actions and key labels. Ignore spaces and case. Reveal matches without another click.
- On an empty result, keep the query and offer a next step, such as “No controls found. Try another word.”
- Explanatory rows provide information. Reserve button borders, pointer cursors and pressed states for actionable rows.

### In-game HUD

While walking, players should see **where to go and what they can do now** at a glance. Decide when a new feature is useful before placing it on screen. Keep the path ahead and both thumb areas clear.

**Baseline**　See the live [exploration HUD](changes/exploration/README.md) and [schedule following](changes/follow-hud/README.md) captures. Start with the [shared icons and behavior](../public/ui/exploration.js) and [HUD styles](../src/ui/exploration.css).

| Purpose | Placement and appearance |
| --- | --- |
| Persistent actions and status | Stack the minimap, location and schedule at top left. Keep shared commands and character status at top right. Use white line icons with a subtle shadow for top commands. Include key hints on desktop. |
| Goals and progress | Use gold for the schedule and wishes. Show an activity icon, name, direction and distance. Select the location for details. Collapse the wish to a star and title at bottom left. |
| Movement and controls | On touch screens, keep the movement stick at bottom left and jump at bottom right. Prompts must leave both controls in place and accessible. Aim for at least 44 × 44px hit areas on new touch controls. |
| Nearby interactions | Offer actions as targets come into range. Combine duplicate prompts and buttons for the same action. Keep secondary actions reachable, as in the [subway and wish examples](changes/compact-prompts/README.md). |

**Style baseline**　Start 20px inside the safe area on desktop and 12px on touch screens. The collapsed schedule uses 16px activity names on desktop and 14px on touch. Use `#ffdc87` for the activity badge and Stop button, and `#ffda76` for direction and distance. Use the `--hud-edge` text shadow over busy scenery. Change the icon or label as well when the state changes.

**Following a schedule**　Normally the schedule shows direction and distance. When following, emphasize Stop and place a marker with straight-line distance over the walking destination, such as an entrance or a station along the way. Point toward off-screen destinations at the edge of the screen. When the player stops following or moves manually, remove the marker and return the distance to the schedule.

| [PC, destination in view](changes/follow-hud/pc-approach.png) | [Touch, destination out of view](changes/follow-hud/mobile-follow-after.png) |
| --- | --- |
| ![Meal icon and distance over the restaurant entrance.](changes/follow-hud/pc-approach.png) | <img src="changes/follow-hud/mobile-follow-after.png" alt="Meal icon, direction and distance at the right edge." width="180"> |

**Mobile flight icon**　Use the [paired wings SVG](references/flight-wings.svg). Keep the wings apart so the feathers remain distinct at small sizes. In portrait, use a white 32px icon inside a 56px round button.

**Shared interaction control**　While walking outdoors, keep one position for stations, vehicles, shops and people. Change the icon and target name. Place white line icons and text over a soft translucent black background. Omit colored side strips and decorative arrows. Compare the [in-game captures](changes/nearby-actions/README.md) with the mockups below.

| Input | Default mockup | Near a station |
| --- | --- | --- |
| PC 1280 × 720 | ![The space beside the character is clear.](references/proximity-pc-default.png) | ![F key, train icon and station name to the right of the character.](references/proximity-pc-interaction.png) |
| Touch 390 × 844 | <img src="references/proximity-mobile-default.png" width="240" alt="Fly, run and jump at bottom right."> | <img src="references/proximity-mobile-interaction.png" width="240" alt="Station name and round train button above jump."> |

Press `F` or tap to perform the displayed action. Show the closest action first and offer More or a long press to choose among several actions. Keep fly, run and jump visible on touch. Keep vehicle entry, camera controls, automatic flight and the subway map accessible from the travel group on the menu home tab.

## 2. Shared styles

Prefer [existing global variables](../index.html#L57). The first two columns describe the baseline. The final column proposes how to use it.

| Role | Current value | Proposed use |
| --- | --- | --- |
| Menu surface | `rgba(10,13,20,.95)` | Keep the city from competing with longer text. During play, add contrast locally around HUD text and icons. |
| Title, body, supporting text | `--ink`, `--ink-2`, `--ink-3` | White for names and key values, muted blue-gray for details. Keep necessary costs and conditions above the faintest level. |
| Boundaries | `--line`, `--line-hi` | Use for groups and inputs when spacing alone is insufficient. Keep list rows inside a shared border. |
| Selection and primary action | `#090d14` on `#f8fafc` | Use for selected tabs and standard confirmations. Group tabs at the top to distinguish navigation from actions. |
| Navigation and focus | `#a8deff` heading, `#8fdafa` focus | Categories, routes and keyboard focus. Communicate selection through shape and state attributes as well. |
| Goals and progress | `#ffdc8e` goal action, `#ffda90` level | Reserve for destinations, rewards and progress. Use white for ordinary confirmation or start actions. |

Keep the profile gradient specific to the player summary. The scope of gold is open for review.

### Type and spacing

**Baseline**　The stack is `Pretendard Variable, system-ui, -apple-system, sans-serif`. Sizes below are CSS pixels at default zoom.

| Role | Current size and weight | Proposed use |
| --- | --- | --- |
| Window and player titles | Menu 16 / 900, profile 16 | One leading item per area |
| Group and Help headings | 14 and 13.5 | Short, concrete names |
| Body, button, Help row | 13, 12.5 / 700, 12.5 / 550 | Start at 1.5 line height for prose and 1.35 for short lookup rows |
| Caption and key | 12 and 10.5 / 700 monospace | Keep key styling for keys. Use tabular numbers for time, XP and prices. |

**Proposal**　Start with 6 to 8px between icon and text, 8px between siblings, 12px between sections and 14px inside a window. Retain the 18px wide Home inset and 10px Help column gap. Start with radii of 8px for tabs, 9px for buttons, 10px for tiles, 12px for groups and 14px for menus. Let short rows share a surface.

### In-game controls and reading sizes

Use [controls.css](../public/ui/controls.css) for mission HUDs, indoor tools, game activities and simulation panels. Measure the clickable element in CSS pixels at default zoom. Touch mode follows the input device, even in landscape.

| Role | Desktop | Touch |
| --- | --- | --- |
| Primary action | 40px minimum height | 44px minimum |
| Secondary, icon, close, toggle or tab | 36px minimum in both axes | 44px minimum in both axes |
| Panel heading / activity title | 20 / 16px | 18 / 15px |
| Body / action label / supporting text | 14 / 14 / 12px | 14 / 14 / 12px |

Allow 6px between targets, 12px inside compact panels and 16px between groups. A small glyph sits inside the full target. Allow wrapping and scroll long panels. Use tabular figures for changing values. Show the action name on touch and put keyboard hints on desktop only. Give selected items a shape or weight change, presses immediate feedback and keyboard focus a visible outline.

Place active tasks clear of the map, profile and thumb controls. Keep the destination readable when actions are collapsed. Reuse the vehicle instruments during races, with nitro visible only while racing. Pause incidental prompts behind a blocking screen.

## 3. Components and input

| Existing element | Proposal |
| --- | --- |
| `.ui-b.pri`, `.ui-b` | Emphasize one preferred action per decision. Name the outcome, such as “Save location”. Give equally valid choices equal weight. |
| `.ui-tile` | Launch a feature with a line icon, label and optional key. Keep one icon style per row. |
| `.ui-group` | Pair native `details` and `summary`. Make the full summary interactive with a baseline height of at least 48px. |
| `.ui-tabs`, `.ui-seg`, `.ui-tog` | Switch views, choose one value or toggle a setting respectively. Distinguish focus from selection and expose state to assistive technology. |
| `.ui-in`, `kbd` | Name search fields accessibly. Make key labels distinct from buttons. Wrap long chords within 52% of a Help row. |

**Proposal**　Show a 2px keyboard focus outline. Acknowledge presses immediately. Show progress while waiting and a retry path on failure. Explain disabled actions nearby. Start with 140ms for changes and 160ms for menu entry. Skip movement when reduced motion is requested.

Suspend gameplay movement while a dialog is open. Contain focus and restore it on close. The first Esc releases pointer lock when active. Close the topmost window first. Review whether Esc or an outside click commits a choice when outcomes differ.

## 4. Screen size and input mode

**Baseline**

- The menu caps at 864 × 640px with 16px outer margins and accounts for `--uiz`.
- At a menu container width of 680px or more, collapsed PC Home groups form two columns. Expanded groups span both. At 540px or less the profile adjusts spacing and text layout.
- PC Help fits three, two or one columns at a preferred minimum of 248px each. Below that, use the available width. A narrow desktop window retains desktop controls.

**Proposal**

- Adapt columns, spacing and wrapping before shrinking ordinary text. Scroll the body on short screens and keep the last item clear of pinned actions.
- For physical objects like ID cards and phones, scale the internal image, text and spacing together. Lay out external prose and controls separately. Offer magnification or readable details outside the object when small.
- Aim for 44 × 44px hit areas on new touch controls. Some Home controls are 36px or 40px tall. Review spacing before changing them. Keep touch instructions available without hover.

## 5. Rollout and review

**Proposal**　Change one surface at a time. The first comparison is available below.

| Order | Surface | First change | Preserve |
| --- | --- | --- | --- |
| 1 | [Citizen ID comparison](changes/citizen-id/README.md) | Review a white primary “Live as this person” with a secondary “Start as myself” | Card proportions, portrait and complete introduction |
| 2 | Map and places | Align save labels and feedback with Home | Destination, distance and space for map gestures |
| 3 | [In-game HUD](#in-game-hud) and dialogue | Review how players select an action when several targets are in range | Time limits, sightlines and dialogue choices |
| 4 | Phone | Align back behavior, focus and input handoff | Device proportions and app-specific controls |

### Before and after a screen change

- [ ] Can players understand their next action and its result from the initial view?
- [ ] Compare the HUD at one location while idle, entering and leaving interaction range, following and stopping. Can players move and jump with long names or alerts on screen by day and at night?
- [ ] Do mouse, keyboard and touch support opening, closing and focus return without triggering gameplay?
- [ ] Check long names, empty lists, no matches, loading and failure in Korean and English.
- [ ] Compare captures at 1280 × 720, 390 × 844 and 844 × 390. Include 320px widths and in-game zoom where relevant.
- [ ] After building, check for zero overlaps with `npm run ui:overlap`. Inspect card proportions, clipping and hierarchy separately.
- [ ] Provide English for new Korean strings. Check omissions with `node scripts/i18n-extract.mjs --missing`.

### Two decisions for review

1. **Gold.** The draft reserves gold for goals and progress. Review the white and gold options in the linked comparison before extending gold to starting a citizen's day.
2. **Icons.** The draft uses line icons for controls and allows emoji for profiles and emotional cues in stories. Defer bulk replacement.

[Project guidance](../AGENTS.md)　[Overlap coverage](../scripts/ui-overlap-check.mjs)　[PC Help logic](../public/ui/menu.js#L86)
