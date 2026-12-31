import { StyleSheet } from 'react-native'

// The shape every overlay card shares. Use OverlayBackdrop and OverlayCard (OverlaySurface.tsx), which apply these and set the theme's
// backdrop color and corner radius themselves (the backdrop replaces `overlay`'s black, and borderRadius is only MD3's default). The
// title is DialogHeader's, and the button row is overlayActionStyles below.
export const overlayStyles = StyleSheet.create({
  card: {
    alignItems: 'center',
    borderRadius: 28,
    gap: 16,
    maxWidth: 360,
    padding: 24
  },
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.72)',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0
  }
})

// The one action row every card has: an outlined secondary on the left (SecondaryButton), a contained primary on the right, each growing
// to split the row but never narrower than 128.
export const overlayActionStyles = StyleSheet.create({
  // minWidth, never flexBasis. Paper's Button draws its Surface as two nested views on iOS, and only some style keys (flexGrow and
  // width, not flexBasis) reach the outer one, which is this row's item. A flexBasis lands on the inner view, in a column, where it sets
  // the height: every button came out square. minWidth is the same on either axis. Where two don't fit, one wraps under the other
  // (actions' flexWrap), since Paper cuts a label too wide for its button short.
  actionButton: {
    flexGrow: 1,
    minWidth: 128
  },
  // A button alone in the row stays its own size, centered, rather than filling the card.
  actionButtonSingle: {
    minWidth: 128
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    width: '100%'
  }
})
