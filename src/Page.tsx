import { useAutoPaperTheme } from '@rific/auto-paper'
import { Button, IconButton } from '@rific/feedback-press'
import { FadingScrollView } from '@rific/scroll-view/fading'
import { type ReactNode, useState } from 'react'
import { type Insets, Platform, type StyleProp, StyleSheet, type TextStyle, View } from 'react-native'
import { Text } from 'react-native-paper'

import { ConfirmDialog } from './ConfirmDialog'
import { useLettering } from './Lettering'
import { ScrollHoldProvider, useScrollHold } from './ScrollHold'
import { useRoom } from './useRoom'

// Paper's own names for its MD3 Text variants, which it doesn't export.
type MD3TextVariant = 'displayLarge' | 'displayMedium' | 'displaySmall' | 'headlineLarge' | 'headlineMedium' | 'headlineSmall' | 'titleLarge' | 'titleMedium' | 'titleSmall' | 'labelLarge' | 'labelMedium' | 'labelSmall' | 'bodyLarge' | 'bodyMedium' | 'bodySmall'

// The content's padding from the edges of its column.
const CONTENT_SIDE = 20
// In a wide window (below) the arrow stands beside the page, so the page keeps clear of it: its 8pt from the edge, its 40pt box in
// Paper's 6pt margins. The same on both sides, so the page is centered, and as clear of a close button in the other corner.
const BACK_GUTTER = 60
// The wide page's first line is the arrow's: its box's height, 8pt and that margin down. The page starts under the status
// bar, where there is one (an iPad, Android), so nothing scrolls beneath it.
const FIRST_LINE_TOP = 14
const FIRST_LINE_HEIGHT = 40

export interface PageProps {
  title: string
  // Any of Paper's MD3 Text variants. headlineSmall sits close to the 24pt arrow beside it, where a larger one towers over it.
  titleVariant?: MD3TextVariant
  // The title's lettering over its variant (an app's own title font), as DialogHeaderStyleProvider's titleStyle is for dialogs.
  titleStyle?: StyleProp<TextStyle>
  onBack: () => void
  // An X in the right corner in place of the arrow, for a page opened over the screen it's on, from a button in that corner (Settings
  // and its cog): the same spot opens and closes it (Jay, 2026-12-31). A page the app went to keeps the arrow.
  closeButton?: boolean
  // The arrow's accessibility label, or the X's. Without one, VoiceOver and TalkBack announce only "button".
  backLabel?: string
  // Extra touch area on the arrow or the X: the target is the 40pt box, so 4 makes it 48pt, and nothing visible moves.
  hitSlop?: number | Insets
  insets: { top: number; left: number; bottom: number; right: number }
  // The page's own tabs, first on it. In a wide window they're the line beside the arrow, and the title, which names the
  // picked one, isn't drawn.
  tabs?: ReactNode
  // Cap on the page's width, centered (ScreenFrame's would move the arrow in from the window's corner with the page). Omit for no cap.
  maxContentWidth?: number
  // Adds a reset button under the page's content, which asks in a ConfirmDialog first. The words are the app's: only it knows what the
  // reset erases.
  onReset?: () => void
  resetLabel?: string
  resetConfirmTitle?: string
  resetConfirmBody?: string
  // The text's and the background's colors. Literal black and white by appearance unless given.
  fg?: string
  bg?: string
  children: ReactNode
}

// A full screen under a Back arrow (or beside a close button) and a title: the content scrolls, and an optional reset asks before it erases anything. It has no
// opinion on what's on it.
//
// In a wide window there is no header band: on a phone held sideways it kept a sixth of the height whatever was scrolled to
// (Jay, 2026-11-30). The arrow stays in the window's corner, and the page beside it runs the window's whole height, the title its first
// line, scrolling away with the rest. Wide is a window wider than tall, or one with room for the arrow beside a capped page: an iPad
// held upright, whose pages ran its full width until 2027-01-01 (Jay), and which now looks the same both ways up. One element tree
// either way, so turning the device remounts nothing on the page.
export function Page({ title, titleVariant = 'headlineSmall', titleStyle, onBack, closeButton = false, backLabel = closeButton ? 'Close' : 'Back', hitSlop, insets, tabs, maxContentWidth, onReset, resetLabel = 'Reset', resetConfirmTitle = 'Reset Everything?', resetConfirmBody = 'This cannot be undone.', fg: fgOverride, bg: bgOverride, children }: PageProps) {
  const { dark, colors } = useAutoPaperTheme()
  const { title: lettering } = useLettering()
  const [confirmResetVisible, setConfirmResetVisible] = useState(false)
  const showReset = !!onReset
  // Android walks every view on the page each frame it scrolls, on screen or not, so there the page drops
  // the children past its edges until they come back, as a FlatList does (CardTastic's Stats on an LG
  // Stylo 6: 45 fps to 60). They're dropped by their own bounds, and an open menu hangs outside its row's, so
  // a row scrolled off would take its menu with it: while one is open the page holds still. Turning the
  // clipping off for it instead puts every view back at once, half a second on the same phone.
  const clips = Platform.OS === 'android'
  const { held, hold } = useScrollHold(clips)

  const fg = fgOverride ?? (dark ? '#FFFFFF' : '#000000')
  const bg = bgOverride ?? (dark ? '#000000' : '#FFFFFF')

  const { room, onLayout } = useRoom()
  const { width, height } = room
  const beside = BACK_GUTTER + Math.max(insets.left, insets.right)
  const capped = maxContentWidth === undefined ? 0 : (width - maxContentWidth) / 2 + CONTENT_SIDE
  const wide = width > height || capped >= beside
  const side = Math.max(wide ? beside : CONTENT_SIDE, capped)
  const titleText = (
    <Text variant={titleVariant} style={[styles.title, { color: fg }, lettering, titleStyle]}>
      {title}
    </Text>
  )
  const leave = <IconButton icon={closeButton ? 'close' : 'arrow-left'} iconColor={fg} size={24} hitSlop={hitSlop} onPress={onBack} accessibilityLabel={backLabel} />
  // With the X the title starts where the content does.
  const headerSides = closeButton ? { paddingLeft: wide ? 0 : CONTENT_SIDE, paddingRight: 8 + insets.right } : { paddingLeft: 8 + insets.left }

  return (
    <View onLayout={onLayout} style={[styles.container, { backgroundColor: bg }]}>
      <View style={[styles.header, closeButton && styles.closeHeader, wide && [styles.corner, closeButton ? styles.cornerRight : styles.cornerLeft], { paddingTop: 8 + insets.top }, headerSides]} pointerEvents={wide ? 'box-none' : undefined}>
        {!closeButton && leave}
        {!wide && titleText}
        {closeButton && leave}
      </View>

      {/* Fades out at an edge while there is more past it (Jay, 2026-10-16: every scrolling screen alike). */}
      <FadingScrollView style={[styles.scrollView, wide && { marginTop: insets.top }]} contentContainerStyle={[styles.content, wide && styles.contentTop, { paddingBottom: 32 + insets.bottom, paddingHorizontal: side }]} showsVerticalScrollIndicator={false} removeClippedSubviews={clips} scrollEnabled={!held}>
        {wide && !tabs && <View style={styles.firstLine}>{titleText}</View>}
        <ScrollHoldProvider hold={hold}>
          {tabs}
          {children}
        </ScrollHoldProvider>

        {showReset && (
          <Button mode='contained' onPress={() => setConfirmResetVisible(true)} buttonColor={colors.danger} textColor={colors.onDanger} style={styles.resetButton}>
            {resetLabel}
          </Button>
        )}
      </FadingScrollView>

      <ConfirmDialog
        visible={confirmResetVisible}
        title={resetConfirmTitle}
        message={resetConfirmBody}
        confirmLabel='Reset'
        cancelLabel='Cancel'
        icon='alert-outline'
        destructive
        onCancel={() => setConfirmResetVisible(false)}
        onConfirm={() => {
          onReset?.()
          setConfirmResetVisible(false)
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  closeHeader: {
    justifyContent: 'space-between'
  },
  container: {
    flex: 1
  },
  content: {
    gap: 12
  },
  contentTop: {
    paddingTop: FIRST_LINE_TOP
  },
  // Over the page beside it: the header's place in the tree is before the page's.
  corner: {
    position: 'absolute',
    top: 0,
    zIndex: 1
  },
  cornerLeft: {
    left: 0
  },
  cornerRight: {
    right: 0
  },
  firstLine: {
    justifyContent: 'center',
    minHeight: FIRST_LINE_HEIGHT
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    paddingBottom: 8
  },
  resetButton: {
    marginTop: 16
  },
  // Bounds the scroller (FadingScrollView puts it on its outer box): without it a native ScrollView can draw at its content's full
  // height, under the arrow.
  scrollView: {
    flex: 1
  },
  title: {
    flexShrink: 1,
    fontWeight: 'bold'
  }
})
