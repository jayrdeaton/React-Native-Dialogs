// Real @rific/updater talks to expo-updates at module scope, which jsdom hasn't got.
export const useUpdater = jest.fn(() => ({
  check: jest.fn(),
  checking: false,
  updateReady: false
}))
