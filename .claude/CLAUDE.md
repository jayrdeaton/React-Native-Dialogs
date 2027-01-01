# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

# @rific/dialogs

The dialogs, pages and Settings screen Jay's apps share, drawn with React Native Paper. The README is the API. Part of the `@rific` packages, and nothing here is only for games: a game's own rows and words come in through props, from `@tastic/hud`'s `BaseSettingsDialog`.

## Where it came from (2026-12-30)

`@tastic/hud`, a package for games, which How Big? and other apps that aren't games were installing for its dialogs. The audit of the `@rific` and `@tastic` packages that day moved them here (Jay confirmed the names `Page` and `SettingsPage`). What changed on the way:

- **`BaseStatsScreen` is `Page`,** its `title` is required, and its reset words say nothing about stats.
- **`SettingsPage` is the page form of hud's `BaseSettingsDialog`** without the rows only a game has (Edge Guard, How to Play, Rules, Profiles). hud puts those back through `rowsBefore` and `rowsAfter`. There's no card form.
- **`SettingsRow` is new:** hud drew its How to Play, Rules, Profiles and About rows by hand.
- The on/off rows are feedback-press's `SettingsToggle` and `SettingsSection`, not a copy. Checked against hud 0.56.0's page in a browser (402x874, 2026-12-30): every label at the same place, size and color.

The history before the move, with how each decision was reached, is in hud's `.claude/notes/dialogs.md`, `settings.md` and `stats-and-achievements.md`.

## Commands

```bash
npm run verify     # lint, tests, typecheck and build
npm run fix        # ESLint --fix
```

Always run `npm run lint` before finishing any task. Try a change in an app through yalc, always (Jay): `yalc publish` here, `yalc add @rific/dialogs` and `npm install` in the app, then `npm run build && yalc push` here after each change.

## Release

Jay publishes the first version by hand with `jrd npm init`, which also has npm trust this repo's `publish.yml`. After that it's tag-based, with npm trusted publishing (OIDC, no token): `npm run release:patch` (or `:minor`, `:major`) bumps the version and pushes the tag, and `publish.yml` publishes it.

## Architecture

```
src/
  index.ts             - the main entry: everything but Settings
  ConfirmDialog.tsx    - a question with one or two buttons
  OverlaySurface.tsx   - OverlayBackdrop, OverlayCard and useOverlayCardColors: the card every dialog is drawn on
  overlayCard.ts       - the card's and the button row's styles
  DialogHeader.tsx     - the icon and title, and DialogHeaderStyleProvider
  DialogAccent.tsx     - DialogAccentProvider: the player's color as picked
  DialogSurface.tsx    - DialogSurfaceProvider: an app's own card
  Lettering.tsx        - LetteringProvider: an app's own type for titles and labels
  SecondaryButton.tsx  - the outlined button
  useCompactDialog.ts  - whether a card has little height
  Page.tsx             - a title, a back arrow (or a close button) and a scrolling page
  ScrollHold.tsx       - holds a Page still while a menu on it is open (Android)
  ScreenFrame.tsx      - a filling view with its own portal host, pass-through touches or a capped width
  SettingIcon.tsx      - the badge at the front of a settings row
  settings/            - the ./settings entry
    SettingsPage.tsx
    SettingsRow.tsx
    useUpdateConfirmBridge.ts - turns @rific/updater's onConfirm into a ConfirmDialog
    releasedLabel.ts   - "Released today at 10:18 AM"
  __mocks__/           - a stand-in for every peer, mapped in jest.config.cjs
  __tests__/
```

- **`./settings` is apart** so an app that only wants a dialog doesn't need `@rific/updater`. `entries.test.ts` holds what each entry may import, type imports included, since an app's TypeScript reads this source.
- **`react-native` and `browser` both read `src`.** The web has to as well: the two entries share React contexts (`LetteringProvider`, `DialogAccentProvider`), and each `dist` bundle has a copy of its own, so an app on `dist` would set one that Settings never sees. It works because no file reached has a `.web` twin: Metro doesn't pick a platform file for a path in `exports`.
- **`OverlaySurface.tsx` and `overlayCard.ts`** are named so that no two import paths differ only in case. On macOS a resolver that tries `.ts` first took one for the other.
- **`tsconfig.json`** has React Native's `react-native-legacy-deep-imports` condition, for the peers whose source still uses deep imports.

## Dialogs

- **Every dialog is one family** (Jay: "I value consistency above all else"). Build one from `OverlayBackdrop`, `OverlayCard`, `DialogHeader` and `overlayActionStyles`, or use `ConfirmDialog`. Never draw a card, a title or a button row by hand.
- **The card** is the theme's plain surface: no elevation tint, no border, the theme's corner radius, 24pt padding, 360 wide at most.
- **`DialogHeader` has one form:** a 32pt icon beside a bold title. `tone='quiet'` is the only other look.
- **Buttons:** one contained primary on the right, and `SecondaryButton` on the left, in the card's text color and never a theme color. Each is at least 128 wide by `minWidth`: a `flexBasis` lands on the wrong axis in Paper's iOS button.
- **Words** (Jay): labels in Title Case, buttons one word, captions short commands in sentence case with no articles.
- **Android's back** is Cancel, and `ConfirmDialog` always takes the press. The listener is added once per opening, with `onCancel` read through a ref: adding it again each render would put it ahead of anything opened above it since.
- **Blur** follows the player's setting. `BlurView` doesn't read it by itself, so pass `blur={useBlur()}`.
- **A Portal is drawn outside the providers under auto-paper's,** so a dialog reads the accent itself and hands it to its header with `accentHeaderProps`.
- **The accent is opt-in,** never worked out from `paletteTone`: another app's tones are how it wants its fills too.
- **Tried and dropped:** a frosted footer behind a sheet's button. It showed a hard seam on iOS and the web alike. A scrolling body uses `FadingScrollView` from `@rific/scroll-view/fading`.

## Page

- **In a wide window there's no header band:** the arrow stands in the corner and the page runs the full height. Wide is wider than tall, or with room for the arrow beside `maxContentWidth`, so an iPad's pages are the same both ways up (Jay, 2027-01-01: no full-width pages on an upright iPad). `@tastic/profile` draws its two screens by the same rule (`widePage.ts` there): change both. `maxContentWidth` is side padding, not a wrapper, since Android drops only the scroller's direct children. The padding comes from the page's own width where a host puts it in a narrower column (`useRoom`, 0.3.1): from the window's alone, HexFleet's 720 column crushed it to a letter wide.
- **On Android it drops children scrolled off the page** (`removeClippedSubviews`), which took a long stats page from 45 to 60 fps on a slow phone. So nothing may draw outside its own box, and an open menu holds the page still (`useHoldScroll`). Never switch the dropping off on a mounted page: that takes half a second on that phone.
- **`closeButton` is for a page that opens over the screen it's on,** as Settings does: the X is where the games' cog is (8pt in from the window's top and right insets), so one spot opens and closes it, and it replaces the arrow so there's one way out (Jay, 2026-12-31). A page the app navigates to (Stats) keeps the arrow.
- **`hitSlop` stays opt-in** (Jay). Whoever passes it checks what's next to the arrow.

## Settings

- **It's the same in every app.** An app adds its own through `leading`, `rowsBefore`, `rowsAfter` and `children`. Don't add a prop that restyles or renames a shared row. `keepAwakeCaption` is the one exception: only a game can say "mid-match".
- **A row shows only where it does something** (the README's table). Each setting is read from its own package, never handed in.
- **Sound, Music and Haptics wrap two to a row.** Three across cut Haptics off on a 402pt iPhone.
- **Sound and Haptics give their own feedback,** and only when switched on: the automatic kind fires as the finger goes down, before the setting has changed.
- **The silent mode line** is always there on iOS, which gives apps no reliable way to read the switch.
- **`links`** go to a page that lists the games, never to a list of them (Jay): a list would need a release of every app whenever one is added. No address of ours goes in this package. They open with `Linking.openURL`, so a game in play on the web isn't left.
- **Check for Updates asks in a `ConfirmDialog`,** since there the player asked. An update that arrives by itself is `@rific/updater/toast`'s toast, never a dialog. So `useUpdater` here has `autoCheck: false`.
- **Every press goes through feedback-press,** the Appearance picker's segments too.
- **How it's mounted:** one Portal holding a `ScreenFrame` with a portal host of its own, from the first open on and then kept, so it can slide away and its questions open above it. It slides up from the bottom and back (Jay, 2026-12-31), where every card fades: `animation='slide'` on auto-paper's `Dialog`. Not before the first open: mounted always, it threw in any test that drew a screen without Paper's provider.
- **How it fills the window:** auto-paper's `Dialog`, absolute and stretched, past its wrapper's insets by a negative `top` and `bottom`. Its width is the window's in points, never `100%`, which React Native takes from inside the parent's padding there.

## Testing

Jest (`@infinitetoken/jest-config/react-native`, jsdom) with its 70% coverage floor. Every peer is a stand-in from `src/__mocks__`, so a test reads the props a component was drawn with. Only an app shows how it looks.

## Code style

ESLint and Prettier from `@infinitetoken/eslint-config/react-native`: single quotes, no semicolons, no trailing commas, width 1000. No em dashes or en dashes anywhere.
