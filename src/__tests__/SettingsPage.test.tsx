import { AutoAppearancePicker, Dialog, useBlurModule, useThemeSettings } from '@rific/auto-paper'
import { useExpoKeepAwake, useIsTouchPrimaryDevice, useKeepAwakeSettings } from '@rific/core'
import { Button, SegmentedButtons, SettingsToggle, SoundContext, TouchableRipple, useHapticSettings, useMusicSettings, useSoundSettings, useVibration } from '@rific/feedback-press'
import { useUpdater } from '@rific/updater'
import { act, render } from '@testing-library/react'
import { Linking, Platform } from 'react-native'
import { Text } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { mockBackHandlerAdd } from '../__mocks__/react-native'
import { Page } from '../Page'
import { ScreenFrame } from '../ScreenFrame'
import { SettingsPage, type SettingsPageProps } from '../settings'
import { releasedLabel } from '../settings/releasedLabel'

// The real ones, wrapped so a test can read the props they were drawn with.
jest.mock('../Page', () => {
  const actual = jest.requireActual('../Page')
  return { ...actual, Page: jest.fn(actual.Page) }
})
jest.mock('../ScreenFrame', () => {
  const actual = jest.requireActual('../ScreenFrame')
  return { ...actual, ScreenFrame: jest.fn(actual.ScreenFrame) }
})

type Props = Record<string, any>
const mock = (component: unknown) => component as jest.Mock
const lastProps = (component: unknown): Props => mock(component).mock.lastCall![0]
const propsWhere = (component: unknown, match: (props: Props) => boolean): Props => {
  const call = mock(component).mock.calls.findLast(([props]) => match(props))
  if (!call) throw new Error('Nothing like that was drawn')
  return call[0]
}
const toggle = (label: string) => propsWhere(SettingsToggle, (props) => props.label === label)
const row = (label: string) => propsWhere(TouchableRipple, (props) => props.accessibilityLabel === label)
const button = (label: string) => propsWhere(Button, (props) => props.children === label)
const flatStyle = (style: unknown): Props => Object.assign({}, ...[style].flat(Infinity))
const text = () => document.body.textContent!
const inOrder = (...words: string[]) => {
  const places = words.map((word) => text().indexOf(word))
  expect(places).not.toContain(-1)
  expect(places).toEqual([...places].sort((a, b) => a - b))
}

const settings = (props: Partial<SettingsPageProps> = {}) => <SettingsPage visible onDismiss={jest.fn()} version='1.2.3' {...props} />

// What an app hands core's KeepAwakeProvider, and auto-paper's Provider.
const expoKeepAwake = { activateKeepAwakeAsync: jest.fn(), deactivateKeepAwake: jest.fn() }
const expoBlur = { BlurView: () => null }

const os = Platform.OS
beforeEach(() => {
  Platform.OS = 'ios'
  mock(useIsTouchPrimaryDevice).mockReturnValue(true)
  mock(useExpoKeepAwake).mockReturnValue(undefined)
  mock(useBlurModule).mockReturnValue(undefined)
})
afterAll(() => {
  Platform.OS = os
})

describe('SettingsPage', () => {
  describe('the page', () => {
    it("fills the window, square and unblurred, on the theme's surface", () => {
      render(settings())

      expect(lastProps(Dialog)).toMatchObject({ visible: true, blur: false, animation: 'slide' })
      expect(flatStyle(lastProps(Dialog).style)).toMatchObject({ alignSelf: 'stretch', position: 'absolute', left: 0, borderRadius: 0, width: 402, maxWidth: 402 })
      expect(lastProps(Page)).toMatchObject({ title: 'Settings', bg: '#00000f', fg: '#000002' })
    })

    it("runs under the status bar and the home indicator, past the dialog's insets", () => {
      mock(useSafeAreaInsets).mockReturnValueOnce({ top: 59, bottom: 34, left: 0, right: 0 })
      render(settings())

      expect(flatStyle(lastProps(Dialog).style)).toMatchObject({ top: -59, bottom: -34 })
      expect(lastProps(Page).insets).toMatchObject({ top: 59, bottom: 34 })
    })

    it("closes with its close button and with Android's back", () => {
      const onDismiss = jest.fn()
      render(settings({ onDismiss }))

      expect(lastProps(Page).closeButton).toBe(true)
      lastProps(Page).onBack()
      // auto-paper's Dialog calls it for the hardware button.
      lastProps(Dialog).onDismiss()
      expect(onDismiss).toHaveBeenCalledTimes(2)
    })

    it('draws nothing before it first opens, then stays mounted so it can slide away', () => {
      const { rerender } = render(settings({ visible: false }))
      expect(ScreenFrame).not.toHaveBeenCalled()

      rerender(settings())
      expect(lastProps(ScreenFrame)).toMatchObject({ portalHost: true, passThrough: true })

      mock(ScreenFrame).mockClear()
      rerender(settings({ visible: false }))
      expect(ScreenFrame).toHaveBeenCalled()
      expect(lastProps(Dialog).visible).toBe(false)
    })
  })

  describe('where an app adds its own', () => {
    it('leading goes first, children after Appearance, and the shared toggles get a label under leading', () => {
      render(settings({ leading: <>Rules of the game</>, children: <>Board settings</>, links: { support: 'https://example.com' } }))
      inOrder('Rules of the game', 'GENERAL', 'Sound', 'APPEARANCE', 'Board settings', 'ABOUT', 'VERSION 1.2.3', 'Check for Updates')
    })

    it.each([undefined, null, false])('leaves the shared toggles unlabeled when nothing leads (%p)', (leading) => {
      render(settings({ leading }))
      expect(text()).not.toContain('GENERAL')
    })

    it('rowsBefore goes above Keep Awake, and rowsAfter under the toggles and their note', () => {
      mock(useExpoKeepAwake).mockReturnValue(expoKeepAwake)
      render(settings({ rowsBefore: <>Edge Guard</>, rowsAfter: <>How to Play</> }))
      inOrder('Edge Guard', 'Keep Awake', 'Sound', 'Haptics', 'Silent mode', 'How to Play', 'APPEARANCE')
    })

    // Jay, 2026-12-03 (How Big?, on the web): the empty group still took a section's gap, and its label stood over nothing.
    it('draws no toggles group with no row to put in it', () => {
      Platform.OS = 'web'
      const leading = <>Rules of the game</>
      const { rerender } = render(settings({ hideSound: true, leading }))
      expect(text()).not.toContain('GENERAL')

      rerender(settings({ hideSound: true, leading, rowsAfter: <>How to Play</> }))
      inOrder('GENERAL', 'How to Play')
    })
  })

  describe('Keep Awake', () => {
    beforeEach(() => mock(useExpoKeepAwake).mockReturnValue(expoKeepAwake))

    it.each([true, false])("flips @rific/core's setting (from %p)", (enabled) => {
      const set = jest.fn()
      mock(useKeepAwakeSettings).mockReturnValueOnce({ settings: { enabled }, set })
      render(settings())

      expect(toggle('Keep Awake')).toMatchObject({ caption: 'Stop auto-lock', value: enabled })
      toggle('Keep Awake').onValueChange(!enabled)
      expect(set).toHaveBeenCalledWith({ enabled: !enabled })
    })

    it('says what the app has it say', () => {
      render(settings({ keepAwakeCaption: 'Stop auto-lock mid-match' }))
      expect(toggle('Keep Awake').caption).toBe('Stop auto-lock mid-match')
    })

    it('is hidden on a computer, and in an app that never handed over expo-keep-awake', () => {
      mock(useIsTouchPrimaryDevice).mockReturnValue(false)
      const { rerender } = render(settings())
      expect(text()).not.toContain('Keep Awake')

      mock(useIsTouchPrimaryDevice).mockReturnValue(true)
      mock(useExpoKeepAwake).mockReturnValue(undefined)
      rerender(settings())
      expect(text()).not.toContain('Keep Awake')
    })
  })

  describe('Sound, Music and Haptics', () => {
    // The automatic feedback plays before the setting changes, so each gives its own, once it's on.
    it('Sound plays only when switched on, and never by itself', () => {
      const set = jest.fn()
      const selection = jest.fn()
      mock(useSoundSettings).mockReturnValueOnce({ settings: { enabled: false }, set })
      render(<SoundContext.Provider value={{ selection }}>{settings()}</SoundContext.Provider>)

      expect(toggle('Sound')).toMatchObject({ value: false, soundDisabled: true })
      toggle('Sound').onValueChange(true)
      expect(set).toHaveBeenLastCalledWith({ enabled: true })
      expect(selection).toHaveBeenCalledTimes(1)

      toggle('Sound').onValueChange(false)
      expect(set).toHaveBeenLastCalledWith({ enabled: false })
      expect(selection).toHaveBeenCalledTimes(1)
    })

    it('Haptics buzzes only when switched on, and never by itself', () => {
      const set = jest.fn()
      const forceShort = jest.fn()
      mock(useHapticSettings).mockReturnValueOnce({ settings: { vibrate: false }, set })
      mock(useVibration).mockReturnValueOnce({ forceShort })
      render(settings())

      expect(toggle('Haptics')).toMatchObject({ value: false, hapticDisabled: true })
      toggle('Haptics').onValueChange(true)
      toggle('Haptics').onValueChange(false)
      expect(set.mock.calls).toEqual([[{ vibrate: true }], [{ vibrate: false }]])
      expect(forceShort).toHaveBeenCalledTimes(1)
    })

    it('Music is hidden unless asked for, and has a setting of its own', () => {
      const set = jest.fn()
      const { rerender } = render(settings())
      expect(text()).not.toContain('Music')

      mock(useMusicSettings).mockReturnValueOnce({ settings: { enabled: false }, set })
      rerender(settings({ showMusic: true }))
      toggle('Music').onValueChange(true)
      expect(set).toHaveBeenCalledWith({ enabled: true })
    })

    // Jay, 2026-11-14 (HexFleet): the three in one row cut Haptics off on a 402pt iPhone.
    it('go two to a line, a third wrapping onto its own', () => {
      render(settings({ showMusic: true }))
      for (const label of ['Sound', 'Music', 'Haptics']) expect(flatStyle(toggle(label).style)).toMatchObject({ flexBasis: '45%', flexGrow: 1, marginHorizontal: 0 })
    })

    it('hide one at a time, and Haptics always on the web', () => {
      const { rerender } = render(settings({ hideSound: true }))
      expect(text()).not.toContain('Sound')
      expect(text()).toContain('Haptics')

      rerender(settings({ hideHaptics: true }))
      expect(text()).toContain('Sound')
      expect(text()).not.toContain('Haptics')

      Platform.OS = 'web'
      rerender(settings())
      expect(text()).not.toContain('Haptics')
    })

    // Jay, 2026-11-15 (HexFleet): with the iPhone on silent he took the sound for broken.
    it.each<[string, Partial<SettingsPageProps>, string | null]>([
      ['ios', { showMusic: true }, 'Silent mode mutes sound and music'],
      ['ios', {}, 'Silent mode mutes sound'],
      ['ios', { hideSound: true, showMusic: true }, 'Silent mode mutes music'],
      ['ios', { hideSound: true }, null],
      ['android', { showMusic: true }, null],
      ['web', { showMusic: true }, null]
    ])('on %s with %p, the note is %p', (platform, props, note) => {
      Platform.OS = platform as typeof Platform.OS
      render(settings(props))
      const notes = mock(Text)
        .mock.calls.map(([{ children }]) => children)
        .filter((words) => typeof words === 'string' && words.startsWith('Silent mode'))
      expect(notes).toEqual(note ? [note] : [])
    })
  })

  describe('Appearance', () => {
    // Jay, 2026-12-16: every press through feedback-press, so it follows the Sound and Haptics settings.
    it("draws its segments with feedback-press's, and hides with hideAppearance", () => {
      mock(useBlurModule).mockReturnValue(expoBlur)
      const { rerender } = render(settings())
      expect(lastProps(AutoAppearancePicker)).toMatchObject({ segmentedButtons: SegmentedButtons })
      inOrder('APPEARANCE', 'BlurFrost behind dialogs')

      rerender(settings({ hideAppearance: true }))
      expect(text()).not.toMatch(/APPEARANCE|Blur/)
    })

    it("Blur flips auto-paper's own setting", () => {
      mock(useBlurModule).mockReturnValue(expoBlur)
      const set = jest.fn()
      mock(useThemeSettings).mockReturnValueOnce({ settings: { blur: false }, set })
      render(settings())

      expect(toggle('Blur').value).toBe(false)
      toggle('Blur').onValueChange(true)
      expect(set).toHaveBeenCalledWith({ blur: true })
    })

    it.each([
      ['on Android', 'android', expoBlur],
      ['without expo-blur', 'ios', undefined],
      ['for a null module', 'ios', null]
    ] as const)('has no Blur row %s, where nothing would blur', (_name, platform, module) => {
      Platform.OS = platform
      mock(useBlurModule).mockReturnValue(module)
      render(settings())
      expect(text()).not.toContain('Blur')
    })
  })

  describe('About', () => {
    const links = { moreGames: 'https://games.example.com', support: 'https://games.example.com/support', privacy: 'https://games.example.com/privacy' }

    it.each([undefined, {}])('is left out with no pages to open (%p)', (none) => {
      render(settings({ links: none }))
      expect(text()).not.toContain('ABOUT')
    })

    it('has a row only for the pages it was given', () => {
      render(settings({ links: { privacy: links.privacy } }))
      expect(text()).toContain('Privacy Policy')
      expect(text()).not.toMatch(/More Games|Support/)
    })

    it.each(['ios', 'android', 'web'] as const)('opens each page in the browser on %s, and leaves Settings open', (platform) => {
      Platform.OS = platform
      const onDismiss = jest.fn()
      render(settings({ onDismiss, links }))

      for (const [label, url] of [
        ['More Games, Free, with no ads', links.moreGames],
        ['Support, Questions and help', links.support],
        ['Privacy Policy, How your data is handled', links.privacy]
      ]) {
        expect(row(label).accessibilityRole).toBe('link')
        row(label).onPress()
        expect(Linking.openURL).toHaveBeenLastCalledWith(url)
      }
      expect(onDismiss).not.toHaveBeenCalled()
    })

    it('gives the address when nothing on the device can open it', async () => {
      mock(Linking.openURL).mockRejectedValueOnce(new Error('No app can open this'))
      render(settings({ links }))

      await act(async () => row('Support, Questions and help').onPress())

      expect(text()).toContain("Couldn't Open the Page")
      expect(text()).toContain(links.support)
    })
  })

  describe('the update check', () => {
    const updater = () => lastProps(useUpdater)
    const manifest = { createdAt: '2026-01-01T12:00:00.000Z' }

    it('shows with the version on native, and never on the web or with hideUpdateCheck', () => {
      const { rerender } = render(settings())
      inOrder('VERSION 1.2.3', 'Check for Updates')

      rerender(settings({ hideUpdateCheck: true }))
      expect(text()).not.toMatch(/VERSION|Check for Updates/)

      Platform.OS = 'web'
      rerender(settings())
      expect(text()).not.toMatch(/VERSION|Check for Updates/)
    })

    it("checks only when asked, and says when an update's already here", () => {
      const check = jest.fn()
      mock(useUpdater).mockReturnValueOnce({ check, checking: true, updateReady: true })
      render(settings())

      expect(updater()).toMatchObject({ autoCheck: false, autoPrompt: false })
      expect(text()).toContain('VERSION 1.2.3 · UPDATE READY')
      expect(button('Check for Updates')).toMatchObject({ loading: true, disabled: true })
      button('Check for Updates').onPress()
      expect(check).toHaveBeenCalledTimes(1)
    })

    it('hands a failure to the app', () => {
      const onUpdateError = jest.fn()
      render(settings({ onUpdateError }))
      expect(updater().onError).toBe(onUpdateError)
    })

    it.each<[string, () => unknown]>([
      ['OK', () => button('OK').onPress()],
      ["Android's back", () => mockBackHandlerAdd.mock.lastCall![1]()]
    ])('says what it found on a card that %s closes', (_name, close) => {
      render(settings())
      act(() => updater().onInfo('No update', 'You have the latest version.'))
      expect(text()).toContain('You have the latest version.')
      expect(mock(Button).mock.calls.some(([props]) => props.children === 'Cancel')).toBe(false)

      act(() => void close())
      expect(text()).not.toContain('You have the latest version.')
    })

    it.each([
      ['Restart', true],
      ['Later', false]
    ])('asks before restarting into an update, and %s answers %p', async (label, answer) => {
      render(settings())
      let pending!: Promise<boolean>
      act(() => {
        pending = updater().onConfirm(manifest)
      })
      expect(text()).toContain('Update Available')
      expect(text()).toContain(releasedLabel(new Date(manifest.createdAt)))

      act(() => button(label).onPress())
      expect(text()).not.toContain('Update Available')
      await expect(pending).resolves.toBe(answer)
    })
  })
})
