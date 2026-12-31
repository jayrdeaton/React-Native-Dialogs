import { existsSync, readFileSync } from 'fs'
import { dirname, join, relative } from 'path'

// What each entry reaches. The other tests mock every peer, so a slip would only show as an app that won't bundle, or as a `@tastic`
// package installed in an app that isn't a game (an app's TypeScript reads this source, so a type import counts too).
const SRC = join(__dirname, '..')
const BASE = ['react', 'react-native', 'react-native-paper', '@rific/auto-paper', '@rific/feedback-press', '@rific/scroll-view/fading']

function walk(entry: string) {
  const files: string[] = []
  const packages = new Set<string>()
  const queue = [join(SRC, entry)]
  while (queue.length > 0) {
    const file = queue.shift()!
    if (files.includes(file)) continue
    files.push(file)
    const source = readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '')
    for (const [, specifier] of source.matchAll(/(?:\bfrom|\bimport|\bimport\(|\brequire\()\s*['"]([^'"]+)['"]/g)) {
      if (!specifier.startsWith('.')) packages.add(specifier)
      else queue.push([`${specifier}.ts`, `${specifier}.tsx`, `${specifier}/index.ts`].map((path) => join(dirname(file), path)).find((path) => existsSync(path))!)
    }
  }
  return { files, packages: [...packages].sort() }
}

describe('the entries', () => {
  it('the main one needs neither the updater nor safe-area-context', () => {
    expect(walk('index.ts').packages).toEqual([...BASE].sort())
  })

  it('./settings needs them, and core', () => {
    expect(walk('settings/index.ts').packages).toEqual([...BASE, '@rific/core', '@rific/updater', 'react-native-safe-area-context'].sort())
  })

  // `react-native` and `browser` name the same file in package.json, which is only right with no platform file to choose between: Metro
  // picks one for a relative import, never for a path in `exports`.
  it('neither has a .web file', () => {
    const twins = ['index.ts', 'settings/index.ts'].flatMap((entry) => walk(entry).files).filter((file) => existsSync(file.replace(/\.(tsx?)$/, '.web.$1')))
    expect(twins.map((file) => relative(SRC, file))).toEqual([])
  })
})
