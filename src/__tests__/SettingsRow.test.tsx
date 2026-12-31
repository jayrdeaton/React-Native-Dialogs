import { TouchableRipple } from '@rific/feedback-press'
import { render } from '@testing-library/react'
import { Icon } from 'react-native-paper'

import { SettingsRow } from '../settings'

const props = () => (TouchableRipple as unknown as jest.Mock).mock.lastCall![0]
const icons = () => (Icon as unknown as jest.Mock).mock.calls.map(([{ source }]) => source)

describe('SettingsRow', () => {
  it('is one button, read as its label and caption, with its icon on a secondary badge', () => {
    const onPress = jest.fn()
    const { container } = render(<SettingsRow icon='help-circle-outline' label='How to Play' caption='Replay quick intro' onPress={onPress} />)

    expect(container.textContent).toBe('How to PlayReplay quick intro')
    expect(props()).toMatchObject({ accessibilityRole: 'button', accessibilityLabel: 'How to Play, Replay quick intro' })
    expect((Icon as unknown as jest.Mock).mock.lastCall![0]).toMatchObject({ source: 'help-circle-outline', color: '#000005' })
    props().onPress()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('needs no caption', () => {
    const { container } = render(<SettingsRow icon='cog' label='Advanced' onPress={jest.fn()} />)

    expect(container.textContent).toBe('Advanced')
    expect(props().accessibilityLabel).toBe('Advanced')
  })

  it('says it leaves the app when it does', () => {
    render(<SettingsRow external icon='lifebuoy' label='Support' onPress={jest.fn()} />)

    expect(props()).toMatchObject({ accessibilityRole: 'link', accessibilityHint: 'Opens in your browser' })
    expect(icons()).toEqual(['lifebuoy', 'open-in-new'])
  })

  // @rific/feedback-press's SettingsToggle reaches as far, so the two line up in one list.
  it('reaches 12pt past its icon on both sides', () => {
    render(<SettingsRow icon='cog' label='Advanced' onPress={jest.fn()} />)
    expect(props().style).toMatchObject({ marginHorizontal: -12, paddingHorizontal: 12 })
  })
})
