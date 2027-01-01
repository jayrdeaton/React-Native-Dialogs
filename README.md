# @rific/dialogs

Dialogs, pages and a ready-made Settings screen for apps built with [React Native Paper](https://reactnativepaper.com/).

**[Live demo](https://rific.jaydeaton.com/demos/dialogs)**

- **`ConfirmDialog`**: a question with one or two buttons.
- **The parts it's made of** (`OverlayBackdrop`, `OverlayCard`, `DialogHeader`, `SecondaryButton`), for a card of your own that looks like the rest.
- **`Page`**: a title, a back arrow (or a close button) and a scrolling page, for stats, history and the like.
- **`SettingsPage`**: the settings most apps share (sound, haptics, appearance, updates), with room for your own.

Everything takes its colors from the app's theme, light or dark. iOS, Android and the web.

## Installation

```sh
npm install @rific/dialogs @rific/auto-paper @rific/core @rific/feedback-press @rific/scroll-view react-native-paper react-native-safe-area-context
```

`SettingsPage` also needs `@rific/updater`:

```sh
npm install @rific/updater
```

### Peer dependencies

| Package | Version | |
|---------|---------|---|
| `react` | >=19.0.0 | |
| `react-native` | >=0.76.0 | |
| `react-native-paper` | >=5.0.0 | |
| `react-native-safe-area-context` | >=5.0.0 | |
| `@rific/auto-paper` | >=0.21.0 | The theme, and the blur behind a card |
| `@rific/core` | >=0.6.0 | |
| `@rific/feedback-press` | >=0.16.0 | The sound and haptic of every press |
| `@rific/scroll-view` | >=1.3.0 | |
| `@rific/updater` | >=0.4.0 | Optional: only `@rific/dialogs/settings` uses it |

### Setup

Put auto-paper's `Provider` and feedback-press's `FeedbackPressProvider` at the app's root, as their READMEs show. Two things this package needs from them:

- **`FeedbackPressProvider` needs `paper`** (`import * as Paper from 'react-native-paper'`), which it draws its buttons with.
- **Blur needs `expo-blur`**, handed to auto-paper's `Provider` as `expoBlur`. Without it, cards are the theme's plain surface.

## Entries

| Import | Has |
|--------|-----|
| `@rific/dialogs` | Everything but Settings |
| `@rific/dialogs/settings` | `SettingsPage`, `SettingsRow` and `SettingsLinks` |

## `ConfirmDialog`

```tsx
import { ConfirmDialog } from '@rific/dialogs'

<ConfirmDialog
  visible={asking}
  title='Delete Album?'
  message='Its 42 photos go with it.'
  confirmLabel='Delete'
  cancelLabel='Cancel'
  destructive
  onConfirm={remove}
  onCancel={() => setAsking(false)}
/>
```

| Prop | Type | Default | |
|------|------|---------|---|
| `visible` | `boolean` | required | |
| `title` | `string` | required | |
| `message` | `ReactNode` | required | The body text. It can hold more `Text`, for a bold word or a link |
| `confirmLabel` | `string` | required | The filled button |
| `cancelLabel` | `string` | | The outlined button, shown when `onCancel` is given too. Leave it out for a card with one button |
| `onConfirm` | `() => void` | required | |
| `onCancel` | `() => void` | | Cancel, and Android's back button |
| `icon` | `string` | `'help-circle-outline'` | Beside the title |
| `iconColor` | `string` | the title's | The icon alone |
| `destructive` | `boolean` | `false` | The button in the theme's `danger` color, and the title and icon in a shade of it that reads on the card |

It closes only when you set `visible` to `false`. While it's open it always takes Android's back button, so the screen under it never does. On a card with one button, pass `onCancel` anyway if back should close it.

## A card of your own

```tsx
import { DialogHeader, OverlayBackdrop, OverlayCard, overlayActionStyles, SecondaryButton, useOverlayCardColors } from '@rific/dialogs'
import { Button } from '@rific/feedback-press'
import { Text } from 'react-native-paper'

function ResultCard({ onAgain, onQuit }: { onAgain: () => void; onQuit: () => void }) {
  const { fgMuted } = useOverlayCardColors()
  return (
    <OverlayBackdrop>
      <OverlayCard accessibilityViewIsModal>
        <DialogHeader icon='flag-checkered' title='Game Over' />
        <Text style={{ color: fgMuted }}>Score 42</Text>
        <View style={overlayActionStyles.actions}>
          <SecondaryButton onPress={onQuit}>Quit</SecondaryButton>
          <Button mode='contained' onPress={onAgain} style={overlayActionStyles.actionButton}>Again</Button>
        </View>
      </OverlayCard>
    </OverlayBackdrop>
  )
}
```

| Export | |
|--------|---|
| `OverlayBackdrop` | Dims everything behind the card and centers it. Fills its parent. Takes `style` and `onLayout` |
| `OverlayCard` | The card: the theme's surface and corner radius, 360 wide at most. Takes `style`, `accessibilityViewIsModal` and `testID` |
| `DialogHeader` | An icon beside a bold title, in the theme's primary. Takes `icon`, `title`, `color`, `iconColor`, `iconLine` (a thin line round the icon) and `style` |
| `SecondaryButton` | The outlined button, in the card's text color so the filled one is the only color. Takes everything feedback-press's `Button` does |
| `useOverlayCardColors()` | `fg` and `fgMuted` for text, `cardBorder` for lines, and `backdrop` |
| `overlayActionStyles` | `actions` (the row), `actionButton` (each of two buttons) and `actionButtonSingle` (one alone) |
| `overlayStyles` | The card's and the backdrop's own layout styles |

**Blur:** a card blurs what's behind it when the player's Blur setting is on and auto-paper has `expo-blur`. It never does on Android, where `expo-blur` would need to be told what to blur.

**Short screens:** `useCompactDialog()` says when a card has little height to work with, as on a phone held sideways, so its body can tighten. Put its `onLayout` on the `OverlayBackdrop`. `compact` is true under `COMPACT_DIALOG_HEIGHT` (528), and `isCompactDialogHeight(height)` is the same test for a height you already have.

```tsx
const { compact, onLayout } = useCompactDialog()

<OverlayBackdrop onLayout={onLayout}>{/* ... */}</OverlayBackdrop>
```

## `Page`

A whole screen: a back arrow, a title, and content that scrolls and fades out at the bottom.

```tsx
import { Page } from '@rific/dialogs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export default function History() {
  const insets = useSafeAreaInsets()
  return (
    <Page title='History' onBack={router.back} insets={insets} maxContentWidth={640} onReset={clearHistory}>
      <Summary />
      <List />
    </Page>
  )
}
```

| Prop | Type | Default | |
|------|------|---------|---|
| `title` | `string` | required | |
| `onBack` | `() => void` | required | What the arrow, or the close button, does |
| `closeButton` | `boolean` | `false` | An X in the right corner in place of the arrow, for a page that opens over the screen it's on |
| `insets` | `{ top, left, bottom, right }` | required | The safe area, from `useSafeAreaInsets()` |
| `backLabel` | `string` | `'Back'`, or `'Close'` with `closeButton` | What a screen reader calls the arrow or the X |
| `hitSlop` | `number \| Insets` | | Makes the arrow or the X easier to hit. Check what's next to it first |
| `titleVariant`, `titleStyle` | | `'headlineSmall'` | The title's type |
| `tabs` | `ReactNode` | | A row of tabs, first on the page |
| `maxContentWidth` | `number` | | The widest the content gets, centered |
| `onReset` | `() => void` | | Adds a red button at the end, which asks first |
| `resetLabel` | `string` | `'Reset'` | That button, and the one in its question |
| `resetConfirmTitle` | `string` | `'Reset Everything?'` | |
| `resetConfirmBody` | `string` | `'This cannot be undone.'` | |
| `fg`, `bg` | `string` | white on black, or black on white | |

In a window wider than it is tall, or with room for the arrow beside `maxContentWidth` (an iPad held upright), there's no header: the arrow or the X stands in its corner and the content runs the full height beside it. In a column of your own that's narrower than the window, the page goes by the column, and the arrow stands in the column's corner.

**On Android, children scrolled off the page are taken off the screen,** which keeps a long page smooth. So put sections straight inside `Page` rather than in one wrapper, and draw nothing outside a section's own box. A menu that opens past its section would vanish with it, so while one is open, call `useHoldScroll(open)` in it: the page stays still until it closes. `useScrollHold` and `ScrollHoldProvider` are the other half, for a scrolling page of your own.

## `SettingsPage`

```tsx
import { SettingsPage } from '@rific/dialogs/settings'
import { useUpdateErrorToast } from '@rific/updater/toast'

<SettingsPage
  visible={open}
  onDismiss={() => setOpen(false)}
  version='1.2.3'
  links={{ support: 'https://example.com/support', privacy: 'https://example.com/privacy' }}
  onUpdateError={useUpdateErrorToast()}
/>
```

It slides up over whatever screen it's on, so it needs no route and what's under it stays mounted. The X in its right corner and Android's back button close it. Put the button that opens it (a cog) in the same corner, and one spot does both.

Each setting is read from the package it belongs to, so there's nothing to hand in, and a row shows only where it does something:

| Row | Setting | Shows |
|-----|---------|-------|
| Keep Awake | `@rific/core` | On a touch device, in an app that gave core's `KeepAwakeProvider` `expo-keep-awake` |
| Sound | `@rific/feedback-press` | Always, unless `hideSound` |
| Music | `@rific/feedback-press` | With `showMusic` |
| Haptics | `@rific/feedback-press` | On iOS and Android, unless `hideHaptics` |
| Appearance | `@rific/auto-paper` | Always, unless `hideAppearance` |
| Blur | `@rific/auto-paper` | On iOS and the web, in an app that gave auto-paper `expo-blur`, unless `hideAppearance` |
| About | `links` | With at least one page in it |
| Version, Check for Updates | `@rific/updater` | On iOS and Android, unless `hideUpdateCheck` |

On iOS a line under Sound says that silent mode mutes it, since a player whose phone is on silent takes the sound for broken.

### Your own settings

| Prop | Goes |
|------|------|
| `leading` | First, above everything. For what someone most likely opened Settings for. The shared rows then get a GENERAL label |
| `rowsBefore` | Among the shared rows, above Keep Awake |
| `rowsAfter` | Among the shared rows, under Sound, Music and Haptics |
| `children` | Between Appearance and About |

Draw them with feedback-press's `SettingsSection` and `SettingsToggle`, and `SettingsRow` for a row that opens something, and they match the shared ones:

```tsx
import { SettingsPage, SettingsRow } from '@rific/dialogs/settings'
import { SettingsSection, SettingsToggle } from '@rific/feedback-press'

<SettingsPage
  visible={open}
  onDismiss={close}
  version='1.2.3'
  rowsAfter={
    <SettingsRow
      icon='help-circle-outline'
      label='How to Use'
      caption='Replay quick intro'
      onPress={() => {
        close()
        showIntro()
      }}
    />
  }
>
  <SettingsSection label='Map'>
    <SettingsToggle icon='label' label='Place Names' caption='City and country names' value={names} onValueChange={setNames} />
  </SettingsSection>
</SettingsPage>
```

Close Settings before you open something else over the screen, as above, so the two never stack.

### Props

| Prop | Type | Default | |
|------|------|---------|---|
| `visible` | `boolean` | required | |
| `onDismiss` | `() => void` | required | |
| `version` | `string \| number` | required | Shown over Check for Updates |
| `leading`, `rowsBefore`, `rowsAfter`, `children` | `ReactNode` | | Your own settings, above. Leave out what's empty |
| `hideSound`, `hideHaptics`, `hideAppearance`, `hideUpdateCheck` | `boolean` | `false` | |
| `showMusic` | `boolean` | `false` | For an app that plays feedback-press's `useMusic` |
| `keepAwakeCaption` | `string` | `'Stop auto-lock'` | |
| `links` | `SettingsLinks` | | `moreGames`, `support` and `privacy`, each a web address |
| `onUpdateError` | `(message: string) => void` | | Called when a check fails. Show it, or nobody will know |

- **`links`** open in the browser, a new tab on the web, and Settings stays open. If nothing on the device can open one, a card gives the address. Pass at least `privacy`: the App Store requires a link to the privacy policy inside the app as well as in its listing.
- **An update** found by the button is offered on a card that says when it came out: "Released today at 10:18 AM".
- **The status bar** is over the page, and the page is the theme's `surface`. An app that styles its status bar for something else has to restyle it while Settings is open.

### `SettingsRow`

| Prop | Type | Default | |
|------|------|---------|---|
| `icon` | `string` | required | |
| `label` | `string` | required | |
| `caption` | `string` | | A short line under the label |
| `onPress` | `() => void` | required | |
| `external` | `boolean` | `false` | It leaves the app: marks the row, and tells a screen reader |

`SettingIcon`, from the main entry, is the badge at the front of a row: `source`, `color` and `containerColor`.

## An app's own look

Four providers change every dialog and page at once. Set each once, at the app's root. Without them nothing changes.

| Provider | Changes | Goes |
|----------|---------|------|
| `DialogHeaderStyleProvider` | Every `DialogHeader`. `tone='quiet'` draws a small icon beside a title in the theme's plain text color, and `titleStyle` sets the title's type | Above auto-paper's `Provider` |
| `DialogSurfaceProvider` | What a card is made of. `surface` is a component that fills the card behind everything on it, given its corner `radius` | Above auto-paper's `Provider` |
| `LetteringProvider` | `title` is laid over a `Page`'s title, `label` over the headings in Settings | Above auto-paper's `Provider` |
| `DialogAccentProvider` | The main button and the header's icon, drawn in `color` | Under auto-paper's `Provider` |

```tsx
import { DialogAccentProvider, DialogHeaderStyleProvider, DialogSurfaceProvider, type DialogSurfaceProps } from '@rific/dialogs'

const Framed = ({ radius }: DialogSurfaceProps) => <View style={{ flex: 1, borderWidth: 10, borderColor: '#5B3B22', borderRadius: radius, backgroundColor: '#F4E8D3' }} />

<DialogHeaderStyleProvider tone='quiet' titleStyle={{ letterSpacing: 3, textTransform: 'uppercase' }}>
  <DialogSurfaceProvider surface={Framed}>
    <AutoPaperProvider>
      <DialogAccentProvider color={pickedColor}>{/* the app */}</DialogAccentProvider>
    </AutoPaperProvider>
  </DialogSurfaceProvider>
</DialogHeaderStyleProvider>
```

- **A surface** changes no layout, so keep a frame inside the 24 points a card leaves round its edge. A card with one never blurs, so paint all of it. `SettingsPage` doesn't draw it, being a page.
- **The accent** is for a theme that darkens the player's color so it reads as text (auto-paper's `paletteTone`): a yellow button turns brown. This gives the button the yellow back, with a label that reads on it. A `destructive` dialog stays red. A header on a card of your own doesn't see the provider when the card is in a `Portal`, so hand it the colors: `<DialogHeader {...accentHeaderProps(accent)} />`, with `accent` from `useDialogAccent()` read outside the portal (`fill`, `onFill`, `text` and `line`).

`useDialogHeaderStyle()`, `useDialogSurface()` and `useLettering()` read the other three, for a component of your own that should follow them.

## `ScreenFrame`

A view that fills its parent, for a screen or overlay that needs one of these:

| Prop | Type | Default | |
|------|------|---------|---|
| `portalHost` | `boolean` | `false` | Gives it a Paper `Portal.Host`, so dialogs inside it are laid out in it. Never change it on a mounted frame, since that remounts everything inside |
| `passThrough` | `boolean` | `false` | Lets touches through to what's under it, except on its children |
| `maxContentWidth` | `number` | | The widest its content gets, centered |

## License

MIT
