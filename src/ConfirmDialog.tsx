import { getReadableColor, useAutoPaperTheme } from '@rific/auto-paper'
import { Button } from '@rific/feedback-press'
import { type ReactNode, useEffect, useRef } from 'react'
import { BackHandler, StyleSheet, View } from 'react-native'
import { Portal, Text } from 'react-native-paper'

import { accentHeaderProps, useDialogAccent } from './DialogAccent'
import { DialogHeader } from './DialogHeader'
import { overlayActionStyles } from './overlayCard'
import { OverlayBackdrop, OverlayCard, useOverlayCardColors } from './OverlaySurface'
import { SecondaryButton } from './SecondaryButton'

export interface ConfirmDialogProps {
  visible: boolean
  title: string
  message: ReactNode
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel?: () => void
  // Any react-native-paper Icon `source` name, shown in the header (DialogHeader) - defaults to a
  // plain question mark, since this component has no way to know why a caller is asking.
  icon?: string
  // The header icon's own color (DialogHeader's `iconColor`), when it shouldn't match the title; the
  // title and confirm button keep the accent. Defaults to the accent.
  iconColor?: string
  // Whether the confirm button reads as destructive (the theme's `danger` role)
  // instead of the accent's.
  destructive?: boolean
}

// A yes/no question on a themed card, in place of Alert.alert and window.confirm. A backdrop and a centered card rather than Paper's
// Dialog, so it draws the same on every platform: react-native-web's Alert.alert does nothing at all.
export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel, onConfirm, onCancel, icon = 'help-circle-outline', iconColor, destructive = false }: ConfirmDialogProps) {
  const { colors } = useAutoPaperTheme()
  const accent = useDialogAccent()
  const { fg } = useOverlayCardColors()

  // Android's back means Cancel while the dialog is up. It's a Portal over a View, not a Modal, so
  // nothing else catches the press: it would fall through to whatever is underneath (the router, or a
  // screen's own back listener) and close that screen with the dialog still up. RN calls the newest
  // listener first, and this one is added when the dialog opens. Always consumed, even with no
  // onCancel: a dialog with only a confirm button has to be answered, not backed out from under.
  //
  // onCancel goes through a ref (kept current after every commit) so the
  // listener is added once per opening. Callers pass a new arrow each render, and re-adding the
  // listener on each would move it to the top of the stack, ahead of anything opened above it since.
  const onCancelRef = useRef(onCancel)
  useEffect(() => {
    onCancelRef.current = onCancel
  })
  useEffect(() => {
    if (!visible) return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onCancelRef.current?.()
      return true
    })
    return () => subscription.remove()
  }, [visible])

  if (!visible) return null

  const { fill, onFill } = destructive ? { fill: colors.danger, onFill: colors.onDanger } : accent
  // The theme's danger is a fill, the same dark red in light mode and dark, so on a dark card its title takes a lighter shade that reads.
  const header = destructive ? { color: getReadableColor(colors.danger, colors.surface) } : accentHeaderProps(accent)
  const showCancel = cancelLabel !== undefined && onCancel !== undefined

  return (
    <Portal>
      <OverlayBackdrop style={styles.overlay}>
        <OverlayCard style={styles.card}>
          <DialogHeader icon={icon} title={title} {...header} {...(iconColor !== undefined && { iconColor, iconLine: undefined })} />
          <Text variant='bodyLarge' style={[styles.body, { color: fg }]}>
            {message}
          </Text>
          <View style={overlayActionStyles.actions}>
            {showCancel && <SecondaryButton onPress={onCancel}>{cancelLabel}</SecondaryButton>}
            <Button mode='contained' onPress={onConfirm} style={showCancel ? overlayActionStyles.actionButton : overlayActionStyles.actionButtonSingle} buttonColor={fill} textColor={onFill}>
              {confirmLabel}
            </Button>
          </View>
        </OverlayCard>
      </OverlayBackdrop>
    </Portal>
  )
}

const styles = StyleSheet.create({
  body: {
    textAlign: 'center'
  },
  // The card's full 360: without a width it sizes to its words, and its buttons wrap sooner than they have to.
  card: {
    width: '100%'
  },
  // Clear of the screen's edges where the screen is narrower than the card.
  overlay: {
    paddingHorizontal: 24
  }
})
