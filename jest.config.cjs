// Every native-backed peer is a stand-in (src/__mocks__), each a jest.fn a test reads the props back from. React Native Web isn't used: jsdom
// lays nothing out, so a layout is checked in an app.
const mocks = {
  '@rific/auto-paper': 'rific-auto-paper',
  '@rific/core': 'rific-core',
  '@rific/feedback-press': 'rific-feedback-press',
  '@rific/scroll-view/fading': 'rific-scroll-view-fading',
  '@rific/updater': 'rific-updater',
  'react-native': 'react-native',
  'react-native-paper': 'react-native-paper',
  'react-native-safe-area-context': 'react-native-safe-area-context'
}

module.exports = require('@infinitetoken/jest-config/react-native')({
  moduleNameMapper: Object.fromEntries(Object.entries(mocks).map(([name, file]) => [`^${name}$`, `<rootDir>/src/__mocks__/${file}.ts`])),
  // Each test reads only its own calls.
  overrides: { clearMocks: true }
})
