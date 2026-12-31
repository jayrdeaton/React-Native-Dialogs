import React from 'react'

const stub = ({ children }: { children?: React.ReactNode }) => children ?? null

const StyleSheet = {
  create: <T extends object>(styles: T): T => styles,
  flatten: (style: unknown) => style,
  absoluteFill: {},
  hairlineWidth: 1
}

const Platform = {
  OS: 'ios' as 'ios' | 'android' | 'web',
  select: <T extends Record<string, unknown>>(spec: T) => spec.ios ?? spec.default
}

// A test that fires Android's back pulls the handler out of mockBackHandlerAdd's calls. Import it from this file, not from 'react-native',
// or TypeScript won't see it.
export const mockBackHandlerRemove = jest.fn()
export const mockBackHandlerAdd = jest.fn((_event: string, _handler: () => boolean) => ({ remove: mockBackHandlerRemove }))
const BackHandler = { addEventListener: mockBackHandlerAdd }

// Resolves like the real one when a browser takes the address.
const Linking = { openURL: jest.fn((_url: string) => Promise.resolve(true)) }

export { BackHandler, Linking, Platform, StyleSheet }
// Draws only its children, so a test reads a View's style from its props here.
export const mockViewRender = jest.fn(({ children }: { children?: React.ReactNode } & Record<string, unknown>) => children ?? null)
export const View = mockViewRender
export const ScrollView = jest.fn(stub)
export const useWindowDimensions = jest.fn(() => ({ width: 402, height: 874, scale: 3, fontScale: 1 }))
