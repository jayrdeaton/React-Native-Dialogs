import React from 'react'

export const getColorRoles = jest.fn((_accent: string, _bg: string) => ({ onColor: '#ffffff' }))

// Says what it was asked for, so a test can tell the shade from the color it came from.
export const getReadableColor = jest.fn((color: string, background: string) => `${color} on ${background}`)

// Only the theme this package reads, each color its own so a test can tell them apart.
export const useAutoPaperTheme = jest.fn(() => ({
  dark: false,
  // OverlayCard rounds its corners like auto-paper's Dialog: 7 x roundness on an MD3 theme.
  isV3: true,
  roundness: 4,
  colors: {
    danger: '#00000b',
    onDanger: '#00000c',
    onPrimary: '#000001',
    onSurface: '#000002',
    onSurfaceVariant: '#000003',
    outlineVariant: '#00000d',
    backdrop: '#00000e',
    primary: '#000004',
    secondary: '#000005',
    secondaryContainer: '#000006',
    onSecondary: '#00000a',
    surface: '#00000f',
    surfaceVariant: '#000007',
    tertiary: '#000008',
    tertiaryContainer: '#000009'
  }
}))

// Drawn in place while it's visible, with no portal.
export const Dialog = jest.fn(({ visible, children }: { visible: boolean; children?: React.ReactNode }) => (visible ? children : null))

export const AutoAppearancePicker = jest.fn(() => null)

// OverlayCard renders on BlurView; the mock is a plain View so tests can find the card and its children.
export const BlurView = jest.fn(({ children, style, ...rest }: { children?: React.ReactNode; style?: unknown; [key: string]: unknown }) => {
  const { View } = jest.requireActual('react-native')
  return React.createElement(View, { style, ...rest }, children)
})

// Blur on, and no expo-blur handed to auto-paper, which it reports as undefined.
export const useThemeSettings = jest.fn(() => ({ settings: { appearance: 'system', blur: true, blurTint: 0.2, color: '#000004', harmony: 'split-complementary' }, set: jest.fn() }))
export const useBlurModule = jest.fn((): unknown => undefined)
// OverlayCard reads the player's Blur setting through this, the same hook auto-paper's Dialog uses.
export const useBlur = jest.fn((override?: boolean) => override ?? true)
