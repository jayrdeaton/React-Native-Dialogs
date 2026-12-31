import React from 'react'

const stub = ({ children }: { children?: React.ReactNode }) => children ?? null

export const TouchableRipple = jest.fn(stub)
export const IconButton = jest.fn(() => null)
export const Button = jest.fn(stub)
export const SegmentedButtons = jest.fn(() => null)

export const SoundContext = React.createContext({ selection: jest.fn(), notification: jest.fn() })

// What the real ones write: the label over the caption, and a section's label in capitals. A test reads a row's props back by its label.
export const SettingsToggle = jest.fn(({ caption, label }: { caption?: string; label: string }) => React.createElement(React.Fragment, null, label, caption))
export const SettingsSection = jest.fn(({ children, label }: { children?: React.ReactNode; label?: string }) => React.createElement(React.Fragment, null, label?.toUpperCase(), children))

export const useHapticSettings = jest.fn(() => ({
  settings: { vibrate: true },
  set: jest.fn()
}))

export const useSoundSettings = jest.fn(() => ({
  settings: { enabled: true },
  set: jest.fn()
}))
export const useMusicSettings = jest.fn(() => ({
  settings: { enabled: true },
  set: jest.fn()
}))

export const useVibration = jest.fn(() => ({
  isEnabled: true,
  selection: jest.fn(),
  notification: jest.fn(),
  short: jest.fn(),
  medium: jest.fn(),
  long: jest.fn(),
  forceShort: jest.fn(),
  forceMedium: jest.fn(),
  forceLong: jest.fn()
}))
