import { AutoAppearancePicker, Dialog, useAutoPaperTheme, useBlurModule, useThemeSettings } from '@rific/auto-paper'
import { useExpoKeepAwake, useIsTouchPrimaryDevice, useKeepAwakeSettings } from '@rific/core'
import { Button, SegmentedButtons, SettingsSection, SettingsToggle, SoundContext, useHapticSettings, useMusicSettings, useSoundSettings, useVibration } from '@rific/feedback-press'
import { useUpdater } from '@rific/updater'
import { type ReactNode, useContext, useState } from 'react'
import { Linking, Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Portal, Text } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ConfirmDialog } from '../ConfirmDialog'
import { useLettering } from '../Lettering'
import { Page } from '../Page'
import { ScreenFrame } from '../ScreenFrame'
import { releasedLabel } from './releasedLabel'
import { SettingsRow } from './SettingsRow'
import { useUpdateConfirmBridge } from './useUpdateConfirmBridge'

// The app's own web pages, each a row in the About section. Leave one out to hide its row.
export interface SettingsLinks {
  // Where the app's other games are listed. One page that stays current, rather than a list of games in every app, which would need a
  // release of each one whenever a game is added (Jay, 2026-12-29)
  moreGames?: string
  support?: string
  // The App Store requires a link to the privacy policy inside the app, not only in its listing (guideline 5.1.1(i))
  privacy?: string
}

type AboutLink = { key: keyof SettingsLinks; label: string; caption: string; icon: string }

const ABOUT_LINKS: readonly AboutLink[] = [
  { key: 'moreGames', label: 'More Games', caption: 'Free, with no ads', icon: 'gamepad-variant-outline' },
  { key: 'support', label: 'Support', caption: 'Questions and help', icon: 'lifebuoy' },
  { key: 'privacy', label: 'Privacy Policy', caption: 'How your data is handled', icon: 'shield-lock-outline' }
]

export interface SettingsPageProps {
  // Opens over whatever screen it's on, so what's under it stays mounted and it needs no route.
  visible: boolean
  onDismiss: () => void
  // The app's own version, shown over Check for Updates.
  version: string | number
  // Sections shown first, above every shared one: what someone opening Settings is most likely there for (Solitaire's rules, Jay
  // 2026-11-10). The shared toggles then get a General label, so every gap between sections is still followed by one.
  leading?: ReactNode
  // Sections between Appearance and About.
  children?: ReactNode
  // Rows of the app's own among the shared toggles: above Keep Awake, and under Sound, Music and Haptics. Draw them with
  // @rific/feedback-press's SettingsToggle and this package's SettingsRow, and leave the prop out (or null) when there are none.
  rowsBefore?: ReactNode
  rowsAfter?: ReactNode
  hideSound?: boolean
  // Native only whether hidden or not.
  hideHaptics?: boolean
  // Opt in, unlike the rows above: a Music toggle beside Sound, for an app that plays @rific/feedback-press's useMusic.
  showMusic?: boolean
  hideAppearance?: boolean
  // What Keep Awake says it does, for an app that can say it better (a game's "Stop auto-lock mid-match"). The row shows by itself, on a
  // touch device in an app that handed expo-keep-awake to @rific/core's KeepAwakeProvider.
  keepAwakeCaption?: string
  // The About section. Leave it out, or every page in it, and there's no section.
  links?: SettingsLinks
  // For a native app that takes no updates over the air. The web never has the row.
  hideUpdateCheck?: boolean
  // Called when a check fails: show it (@rific/updater/toast's useUpdateErrorToast), or the player never hears.
  onUpdateError?: (message: string) => void
}

const has = (node: ReactNode) => node !== undefined && node !== null && node !== false

// A whole Settings screen for the settings every app shares: Keep Awake, Sound, Music, Haptics, Appearance, the app's web pages and the
// update check, each read from its own package's settings rather than handed in. A row shows only where it does something.
export function SettingsPage({ visible, onDismiss, version, leading, children, rowsBefore, rowsAfter, hideSound = false, hideHaptics = false, showMusic = false, hideAppearance = false, keepAwakeCaption = 'Stop auto-lock', links, hideUpdateCheck = false, onUpdateError }: SettingsPageProps) {
  const { colors } = useAutoPaperTheme()
  const { label: lettering } = useLettering()
  const window = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const isTouchPrimary = useIsTouchPrimaryDevice()
  const { settings: hapticSettings, set: setHapticSettings } = useHapticSettings()
  const { settings: soundSettings, set: setSoundSettings } = useSoundSettings()
  const { settings: musicSettings, set: setMusicSettings } = useMusicSettings()
  const { settings: keepAwakeSettings, set: setKeepAwakeSettings } = useKeepAwakeSettings()
  const expoKeepAwake = useExpoKeepAwake()
  const { settings: themeSettings, set: setThemeSettings } = useThemeSettings()
  const expoBlur = useBlurModule()
  // Sound and Haptics give their own feedback. The automatic kind fires as the finger goes down, before the setting changes, so turning
  // one off would click and turning it on would be silent. Each row switches off its own channel and fires it by hand, once it's on.
  const sound = useContext(SoundContext)
  const { forceShort: forceHapticFeedback } = useVibration()
  // What the update check, or a page that couldn't be opened, has to say: a card, where @rific/updater would use Alert.alert.
  const [infoMessage, setInfoMessage] = useState<{ title: string; message: string } | null>(null)
  // autoCheck off: the app's own useUpdater already checks in the background, and a second one would double every check. This one only
  // checks when asked, and asks back before it restarts.
  const { manifest: updateManifest, onConfirm: onUpdateConfirm, respond: respondToUpdateConfirm } = useUpdateConfirmBridge()
  const { check, checking, updateReady } = useUpdater({
    autoCheck: false,
    autoPrompt: false,
    onConfirm: onUpdateConfirm,
    onError: onUpdateError,
    onInfo: (title, message) => setInfoMessage({ title, message })
  })
  // Mounted from the first open on and then kept, so the page still slides away after `visible` turns false. Not before: a screen that
  // never opens Settings has no extra layer, and the Portal mounts at open time, above any mounted earlier.
  const [opened, setOpened] = useState(visible)
  if (visible && !opened) setOpened(true)
  if (!opened) return null

  // A computer stays awake by itself while someone uses its keyboard or mouse, and core withholds the module from a browser that can't
  // keep the screen on.
  const showKeepAwake = isTouchPrimary && expoKeepAwake !== undefined
  const showSound = !hideSound
  const showHaptics = Platform.OS !== 'web' && !hideHaptics
  // Where turning it on would change something: Android's BlurView needs a target these cards don't have, and an app has to hand
  // expo-blur to auto-paper's Provider.
  const showBlur = Platform.OS !== 'android' && expoBlur !== undefined && expoBlur !== null
  const showUpdateCheck = Platform.OS !== 'web' && !hideUpdateCheck
  // iOS's silent mode mutes both, since feedback-press plays them in the ambient audio session, and iOS won't tell an app the switch is
  // on. Someone who doesn't know that thinks the sound is broken (Jay, HexFleet, 2026-11-15). Android's leaves media playing.
  const silentNote = Platform.OS !== 'ios' ? null : showSound && showMusic ? 'Silent mode mutes sound and music' : showSound ? 'Silent mode mutes sound' : showMusic ? 'Silent mode mutes music' : null
  // With no row at all there's no group: an empty one still took a section's gap, and its label stood over nothing (Jay, 2026-12-03).
  const hasToggles = has(rowsBefore) || showKeepAwake || showSound || showMusic || showHaptics || has(rowsAfter)

  const aboutLinks = ABOUT_LINKS.filter(({ key }) => links?.[key])
  // openURL rejects where nothing on the device can open a web page (a browser switched off by parental controls), and the card then
  // gives the address, so it can still be read on another device.
  const openLink = (url: string) => Linking.openURL(url).catch(() => setInfoMessage({ title: "Couldn't Open the Page", message: url }))

  return (
    <Portal>
      {/* A host of its own, so the page and the cards opened from it share one. */}
      <ScreenFrame portalHost passThrough>
        {/* auto-paper's Dialog with its card stretched over the whole window, status bar and home indicator included, so the page slides up,
          takes Android's back button and closes as a dialog does. Never blurred: what's behind it is a whole screen. */}
        <Dialog visible={visible} onDismiss={onDismiss} animation='slide' blur={false} style={[styles.page, { bottom: -insets.bottom, maxWidth: window.width, top: -insets.top, width: window.width }]}>
          <Page title='Settings' onBack={onDismiss} closeButton hitSlop={4} insets={insets} maxContentWidth={PAGE_MAX_WIDTH} fg={colors.onSurface} bg={colors.surface}>
            <View style={styles.sections}>
              {has(leading) && leading}

              {hasToggles && (
                <SettingsSection label={has(leading) ? 'General' : undefined} labelStyle={lettering}>
                  <View style={styles.rows}>
                    {rowsBefore}
                    {showKeepAwake && <SettingsToggle label='Keep Awake' caption={keepAwakeCaption} icon={['eye', 'eye-closed']} value={keepAwakeSettings.enabled} onValueChange={(enabled) => setKeepAwakeSettings({ enabled })} />}
                    {(showSound || showMusic || showHaptics) && (
                      <View style={styles.pair}>
                        {showSound && (
                          <SettingsToggle
                            label='Sound'
                            icon={['volume-high', 'volume-off']}
                            value={soundSettings.enabled}
                            soundDisabled
                            onValueChange={(enabled) => {
                              setSoundSettings({ enabled })
                              if (enabled) sound.selection?.()
                            }}
                            style={styles.paired}
                          />
                        )}
                        {/* No sound of its own when switched on: the music fading in says so. */}
                        {showMusic && <SettingsToggle label='Music' icon={['music', 'music-off']} value={musicSettings.enabled} onValueChange={(enabled) => setMusicSettings({ enabled })} style={styles.paired} />}
                        {showHaptics && (
                          <SettingsToggle
                            label='Haptics'
                            icon={['vibrate', 'vibrate-off']}
                            value={hapticSettings.vibrate}
                            hapticDisabled
                            onValueChange={(vibrate) => {
                              setHapticSettings({ vibrate })
                              if (vibrate) forceHapticFeedback()
                            }}
                            style={styles.paired}
                          />
                        )}
                      </View>
                    )}
                    {silentNote && (
                      <Text variant='bodySmall' style={[styles.silentNote, { color: colors.onSurfaceVariant }]}>
                        {silentNote}
                      </Text>
                    )}
                    {rowsAfter}
                  </View>
                </SettingsSection>
              )}

              {!hideAppearance && (
                <SettingsSection label='Appearance' labelStyle={lettering}>
                  <AutoAppearancePicker showLabels={false} segmentedButtons={SegmentedButtons} />
                  {showBlur && <SettingsToggle label='Blur' caption='Frost behind dialogs' icon={['blur', 'blur-off']} value={themeSettings.blur} onValueChange={(blur) => setThemeSettings({ blur })} />}
                </SettingsSection>
              )}

              {children}

              {/* Under the app's own sections and over the version, where people look for them. Settings stays open behind the browser. */}
              {aboutLinks.length > 0 && (
                <SettingsSection label='About' labelStyle={lettering}>
                  <View style={styles.rows}>
                    {aboutLinks.map(({ key, label, caption, icon }) => (
                      <SettingsRow key={key} external icon={icon} label={label} caption={caption} onPress={() => void openLink(links![key]!)} />
                    ))}
                  </View>
                </SettingsSection>
              )}

              {showUpdateCheck && (
                <SettingsSection label={`Version ${version}${updateReady ? ' · Update Ready' : ''}`} labelStyle={lettering}>
                  <Button mode='outlined' onPress={check} loading={checking} disabled={checking}>
                    Check for Updates
                  </Button>
                </SettingsSection>
              )}
            </View>
          </Page>
        </Dialog>
        <ConfirmDialog visible={!!updateManifest} title='Update Available' message={updateManifest ? releasedLabel(new Date(updateManifest.createdAt)) : ''} confirmLabel='Restart' cancelLabel='Later' icon='update' onConfirm={() => respondToUpdateConfirm(true)} onCancel={() => respondToUpdateConfirm(false)} />
        {/* onCancel with no cancelLabel adds no button: it's so Android's back closes the card the way OK does. */}
        <ConfirmDialog visible={!!infoMessage} title={infoMessage?.title ?? ''} message={infoMessage?.message ?? ''} confirmLabel='OK' icon='information-outline' onConfirm={() => setInfoMessage(null)} onCancel={() => setInfoMessage(null)} />
      </ScreenFrame>
    </Portal>
  )
}

// The column's width, padding included in a window wider than tall and the rows' own in any other.
const PAGE_MAX_WIDTH = 640

const styles = StyleSheet.create({
  // Out of the dialog wrapper's padding and past the card's 400 cap, rounded corners and all. `stretch` undoes the card's own centering:
  // on the web an absolute box with any other alignment is as tall as its content, whatever its top and bottom, and nothing scrolled. Its
  // width is the window's in points (above): React Native takes a percentage on an absolute box from inside its parent's padding.
  page: {
    alignSelf: 'stretch',
    borderRadius: 0,
    left: 0,
    position: 'absolute'
  },
  // Reaches past its rows as a row on its own does (SettingsToggle's 12pt), since the ones in it don't.
  pair: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginHorizontal: -12
  },
  // Two to a line. Three don't fit across a phone (Haptics was cut off on a 402pt iPhone), so a third wraps and fills its own.
  paired: {
    flexBasis: '45%',
    flexGrow: 1,
    marginHorizontal: 0
  },
  rows: {
    gap: 4
  },
  sections: {
    alignSelf: 'center',
    gap: 24,
    maxWidth: PAGE_MAX_WIDTH,
    width: '100%'
  },
  // Lined up with the toggles' labels: past the 36pt badge and the 12pt gap.
  silentNote: {
    marginBottom: 4,
    paddingLeft: 48
  }
})
