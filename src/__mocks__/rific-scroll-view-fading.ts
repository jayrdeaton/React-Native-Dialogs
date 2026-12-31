import React from 'react'

// A pass-through to the react-native mock's ScrollView.
export const FadingScrollView = jest.fn((props: { children?: React.ReactNode; [key: string]: unknown }) => {
  const { ScrollView } = jest.requireActual('./react-native')
  return React.createElement(ScrollView, props, props.children)
})
