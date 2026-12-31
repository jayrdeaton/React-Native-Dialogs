import { SettingsSection } from '@rific/feedback-press'
import { render } from '@testing-library/react'
import { Text } from 'react-native-paper'

import { LetteringProvider } from '../Lettering'
import { Page } from '../Page'
import { SettingsPage } from '../settings'

const TITLE = { fontFamily: 'AlphaSketch', textTransform: 'uppercase' } as const
const LABEL = { fontFamily: 'AlphaSketch', fontWeight: 'normal' } as const
const INSETS = { top: 0, left: 0, bottom: 0, right: 0 }

// Every style the text was drawn with.
const styleOf = (text: string) => [(Text as unknown as jest.Mock).mock.calls.find(([props]) => props.children === text)?.[0].style].flat(Infinity)

const page = (
  <Page title='History' onBack={jest.fn()} insets={INSETS}>
    <Text>row</Text>
  </Page>
)

// An app's own lettering (AlphaTastic's title font, 2026-11-19), laid over the titles and labels.
describe('LetteringProvider', () => {
  it("letters a page's title, and nothing on it", () => {
    render(<LetteringProvider title={TITLE}>{page}</LetteringProvider>)

    expect(styleOf('History')).toContainEqual(TITLE)
    expect(styleOf('row')).not.toContainEqual(TITLE)
  })

  it("letters Settings' section labels", () => {
    render(
      <LetteringProvider label={LABEL}>
        <SettingsPage visible onDismiss={jest.fn()} version={1} leading={<Text>rules</Text>} links={{ support: 'https://example.com' }} />
      </LetteringProvider>
    )

    expect((SettingsSection as unknown as jest.Mock).mock.calls.map(([props]) => [props.label, props.labelStyle])).toEqual([
      ['General', LABEL],
      ['Appearance', LABEL],
      ['About', LABEL],
      ['Version 1', LABEL]
    ])
  })

  it('changes nothing without it', () => {
    render(page)

    expect(styleOf('History')).not.toContainEqual(TITLE)
  })
})
