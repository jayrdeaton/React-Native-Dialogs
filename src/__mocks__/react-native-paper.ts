import React from 'react'

export const Icon = jest.fn(() => null)

export const Text = jest.fn(({ children }: { children?: React.ReactNode }) => children ?? null)

// Drawn in place, with no host to be sent to.
export const Portal = Object.assign(
  jest.fn(({ children }: { children?: React.ReactNode }) => children ?? null),
  { Host: jest.fn(({ children }: { children?: React.ReactNode }) => children ?? null) }
)
