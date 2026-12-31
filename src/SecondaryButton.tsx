import { Button, type ButtonProps } from '@rific/feedback-press'

import { overlayActionStyles } from './overlayCard'
import { useOverlayCardColors } from './OverlaySurface'

export type SecondaryButtonProps = ButtonProps

// The secondary action on a card's action row (Cancel, Skip, Back, Quit): outlined, labeled in the card's own text color rather than
// Paper's default (the theme's primary), and sized as one of the row's buttons. It takes no theme color, so the contained primary
// beside it is the card's only colored button (Jay, 2026-10-20). Every prop overrides those defaults, and a `style` is laid over the
// row's button style.
export function SecondaryButton({ style, ...props }: SecondaryButtonProps) {
  const { fg } = useOverlayCardColors()
  return <Button mode='outlined' textColor={fg} {...props} style={[overlayActionStyles.actionButton, style]} />
}
