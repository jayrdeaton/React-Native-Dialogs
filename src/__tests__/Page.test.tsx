import { Button, IconButton } from '@rific/feedback-press'
import { FadingScrollView } from '@rific/scroll-view/fading'
import { act, render } from '@testing-library/react'
import { useEffect } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import { Text } from 'react-native-paper'

import { mockBackHandlerAdd, mockViewRender } from '../__mocks__/react-native'
import { Page } from '../Page'
import { useHoldScroll } from '../ScrollHold'

const INSETS = { top: 0, left: 0, bottom: 0, right: 0 }
const LETTERING = { fontFamily: 'AlphaSketch' }

// A popover on the page: it holds the page still while it's open.
function Popover({ visible }: { visible: boolean }) {
  useHoldScroll(visible)
  return visible ? <Text>menu</Text> : null
}

// Read off the Text mock: neither it nor View leaves an element of its own to find.
function renderedTexts() {
  return (Text as jest.Mock).mock.calls.map((c) => c[0].children)
}

// Every View drawn, as its flattened list of styles.
const flatten = (style: unknown): Record<string, unknown>[] =>
  ([] as unknown[])
    .concat(style as never)
    .flat(Infinity)
    .filter(Boolean) as Record<string, unknown>[]
const viewStyles = (): Record<string, unknown>[][] => (mockViewRender as jest.Mock).mock.calls.map((call) => flatten((call[0] as { style?: unknown }).style))

describe('Page', () => {
  it('renders the back button and title, and its children', () => {
    render(
      <Page title='History' onBack={jest.fn()} insets={INSETS}>
        <Text>section content</Text>
      </Page>
    )

    expect(renderedTexts()).toContain('History')
    expect(renderedTexts()).toContain('section content')
    expect((IconButton as jest.Mock).mock.calls[0][0].icon).toBe('arrow-left')
  })

  it('scrolls its content (children and the reset button) in a FadingScrollView', () => {
    render(
      <Page title='History' onBack={jest.fn()} insets={INSETS} onReset={jest.fn()}>
        <Text>section content</Text>
      </Page>
    )

    const scrollCalls = (FadingScrollView as unknown as jest.Mock).mock.calls
    expect(scrollCalls.length).toBeGreaterThan(0)
    expect(scrollCalls[scrollCalls.length - 1][0].showsVerticalScrollIndicator).toBe(false)
    expect(renderedTexts()).toContain('section content')
    const buttonCalls = (Button as jest.Mock).mock.calls
    expect(buttonCalls[buttonCalls.length - 1][0].children).toBe('Reset')
  })

  // Android walks every view on the page each frame it scrolls, on screen or not: 45 fps on an LG Stylo 6
  // in CardTastic's Stats, 60 with the children past the edges dropped. They're dropped by their own
  // bounds, and an open menu hangs outside its row's, so a row scrolled off took its menu with it.
  describe('its off-screen children', () => {
    const originalOS = Platform.OS
    const scrollProps = () => (FadingScrollView as unknown as jest.Mock).mock.calls.at(-1)![0]
    const page = (...open: boolean[]) => (
      <Page title='History' onBack={jest.fn()} insets={INSETS}>
        {open.map((visible, i) => (
          <Popover key={i} visible={visible} />
        ))}
      </Page>
    )

    afterEach(() => {
      Platform.OS = originalOS
    })

    it('are dropped on Android, the page holding still from a menu on it opening until the last one closes', () => {
      Platform.OS = 'android'
      const { rerender } = render(page(false, false))
      expect(scrollProps()).toMatchObject({ removeClippedSubviews: true, scrollEnabled: true })

      for (const open of [
        [true, false],
        [true, true],
        [false, true]
      ]) {
        rerender(page(...open))
        expect(scrollProps()).toMatchObject({ removeClippedSubviews: true, scrollEnabled: false })
      }

      rerender(page(false, false))
      expect(scrollProps()).toMatchObject({ removeClippedSubviews: true, scrollEnabled: true })
    })

    it('let the page scroll again once an open menu is unmounted', () => {
      Platform.OS = 'android'
      const { rerender } = render(page(true))
      expect(scrollProps().scrollEnabled).toBe(false)

      rerender(page())

      expect(scrollProps().scrollEnabled).toBe(true)
    })

    it.each(['ios', 'web'] as const)('stay on %s, where the page scrolls under an open menu', (os) => {
      Platform.OS = os
      const { rerender } = render(page(false))
      ;(FadingScrollView as unknown as jest.Mock).mockClear()

      rerender(page(true))

      expect(scrollProps()).toMatchObject({ removeClippedSubviews: false, scrollEnabled: true })
      // The rerender's own, and none from the menu.
      expect((FadingScrollView as unknown as jest.Mock).mock.calls).toHaveLength(1)
    })
  })

  // Jay, 2026-11-30: on a phone held sideways the header band kept a sixth of the height, whatever was scrolled to.
  describe('in a wide window', () => {
    const setWindow = (width: number, height: number) => (useWindowDimensions as jest.Mock).mockReturnValue({ width, height, scale: 3, fontScale: 1 })
    const scrollProps = () => (FadingScrollView as unknown as jest.Mock).mock.calls.at(-1)![0]
    const contentStyle = () => Object.assign({}, ...flatten(scrollProps().contentContainerStyle))
    const scrollStyle = () => Object.assign({}, ...flatten(scrollProps().style))
    // The header's View is the one that pads itself to the corner; the window's height is kept by whatever isn't absolute.
    const header = () => Object.assign({}, ...viewStyles().find((styles) => styles.some((style) => 'paddingLeft' in style))!)
    const page = (props: Partial<Parameters<typeof Page>[0]> = {}) => (
      <Page title='Stats' onBack={jest.fn()} insets={INSETS} {...props}>
        <Text>section content</Text>
      </Page>
    )

    beforeEach(() => setWindow(874, 402))
    afterEach(() => setWindow(402, 874))

    it('the arrow stands in the corner over the page, and the title is the first line of what scrolls', () => {
      render(page({ insets: { ...INSETS, left: 62 } }))

      expect(header()).toMatchObject({ position: 'absolute', top: 0, left: 0, zIndex: 1, paddingTop: 8, paddingLeft: 70 })
      expect(renderedTexts()).toEqual(['Stats', 'section content'])
      expect(contentStyle()).toMatchObject({ paddingTop: 14 })
    })

    it('upright, the header keeps its place above the page', () => {
      setWindow(402, 874)
      render(page({ maxContentWidth: 640 }))

      expect(header().position).toBeUndefined()
      expect(contentStyle().paddingTop).toBeUndefined()
      expect(contentStyle().paddingHorizontal).toBe(20)
    })

    it('keeps the page clear of the arrow, the same on both sides, and starts it under the status bar', () => {
      render(page({ insets: { top: 24, left: 62, right: 34, bottom: 0 } }))

      expect(contentStyle().paddingHorizontal).toBe(122)
      expect(scrollStyle().marginTop).toBe(24)
    })

    it('caps the page where there is room for the cap beside the arrow', () => {
      const { unmount } = render(page({ maxContentWidth: 640, insets: { ...INSETS, left: 62 } }))
      expect(contentStyle().paddingHorizontal).toBe(137)
      unmount()

      setWindow(667, 375)
      render(page({ maxContentWidth: 640 }))
      expect(contentStyle().paddingHorizontal).toBe(60)
    })

    // Jay, 2027-01-01: an upright iPad's pages ran its full width.
    it.each([
      ['a 13-inch iPad', 1032, 1376, 216],
      ['an iPad mini', 744, 1133, 72]
    ])('%s held upright has the same page: capped, with the arrow in the corner', (_device, width, height, side) => {
      setWindow(width, height)
      render(page({ maxContentWidth: 640 }))

      expect(header()).toMatchObject({ position: 'absolute', top: 0, left: 0 })
      expect(renderedTexts()).toEqual(['Stats', 'section content'])
      expect(contentStyle()).toMatchObject({ paddingTop: 14, paddingHorizontal: side })
    })

    it('upright with no room beside the cap, keeps the header and still caps the page', () => {
      setWindow(700, 1000)
      render(page({ maxContentWidth: 640 }))

      expect(header().position).toBeUndefined()
      expect(contentStyle().paddingHorizontal).toBe(50)
    })

    it('upright with no cap, runs the full width under its header', () => {
      setWindow(1032, 1376)
      render(page())

      expect(header().position).toBeUndefined()
      expect(contentStyle().paddingHorizontal).toBe(20)
    })

    // HexFleet's pages are a 720 column, and there this one was crushed to a letter's width (2027-01-01).
    it("goes by the room it's given in a column narrower than the window, and by the window again once it fills it", () => {
      setWindow(1440, 900)
      render(page({ maxContentWidth: 640 }))
      expect(contentStyle().paddingHorizontal).toBe(420)
      const { onLayout } = mockViewRender.mock.calls.find(([props]) => props.onLayout)![0] as { onLayout: (e: unknown) => void }
      // What was drawn before is cleared, so header() reads the new one.
      const lay = (width: number, height: number) => {
        mockViewRender.mockClear()
        act(() => onLayout({ nativeEvent: { layout: { width, height } } }))
      }

      lay(720, 900)
      expect(contentStyle().paddingHorizontal).toBe(60)
      expect(header()).toMatchObject({ position: 'absolute', top: 0, left: 0 })

      // No room for the arrow beside the cap in this one.
      lay(600, 900)
      expect(contentStyle().paddingHorizontal).toBe(20)
      expect(header().position).toBeUndefined()

      // Hidden: no size to go by, so the last one stands.
      lay(0, 0)
      expect(contentStyle().paddingHorizontal).toBe(20)

      lay(1440, 900)
      expect(contentStyle().paddingHorizontal).toBe(420)
    })

    // A browser's window growing measures the page before it says its own new size, and never again once the column has stopped growing.
    it('keeps to its column when the window grows after the page was measured', () => {
      setWindow(700, 900)
      const { rerender } = render(page({ maxContentWidth: 640 }))
      const { onLayout } = mockViewRender.mock.calls.find(([props]) => props.onLayout)![0] as { onLayout: (e: unknown) => void }
      act(() => onLayout({ nativeEvent: { layout: { width: 720, height: 900 } } }))

      setWindow(1440, 900)
      rerender(page({ maxContentWidth: 640 }))
      expect(contentStyle().paddingHorizontal).toBe(60)
    })

    it("draws the page's own tabs first, in the title's place", () => {
      const { unmount } = render(page({ tabs: <Text>tabs</Text> }))
      expect(renderedTexts()).toEqual(['tabs', 'section content'])
      unmount()

      ;(Text as jest.Mock).mockClear()
      setWindow(402, 874)
      render(page({ tabs: <Text>tabs</Text> }))
      expect(renderedTexts()).toEqual(['Stats', 'tabs', 'section content'])
    })

    it('turning the window remounts nothing on the page', () => {
      const unmounted = jest.fn()
      const Section = () => {
        useEffect(() => unmounted, [])
        return <Text>section</Text>
      }
      const turned = () => (
        <Page title='History' onBack={jest.fn()} insets={INSETS} tabs={<Section />}>
          <Section />
        </Page>
      )
      const { rerender } = render(turned())

      setWindow(402, 874)
      rerender(turned())
      setWindow(874, 402)
      rerender(turned())

      expect(unmounted).not.toHaveBeenCalled()
    })
  })

  // Jay, 2026-12-31: Settings closes from the spot its cog opened it from.
  describe('with a close button', () => {
    const setWindow = (width: number, height: number) => (useWindowDimensions as jest.Mock).mockReturnValue({ width, height, scale: 3, fontScale: 1 })
    const buttons = () => (IconButton as jest.Mock).mock.calls.map((c) => c[0])
    const header = () => Object.assign({}, ...viewStyles().find((styles) => styles.some((style) => 'paddingRight' in style))!)
    const insets = { top: 24, left: 62, right: 34, bottom: 0 }
    const page = (onBack = jest.fn()) => (
      <Page title='Settings' onBack={onBack} closeButton insets={insets}>
        <Text>section content</Text>
      </Page>
    )

    afterEach(() => setWindow(402, 874))

    it('draws an X in place of the arrow, which calls onBack', () => {
      const onBack = jest.fn()
      render(page(onBack))

      expect(buttons()).toHaveLength(1)
      expect(buttons()[0]).toMatchObject({ icon: 'close', accessibilityLabel: 'Close' })
      buttons()[0].onPress()
      expect(onBack).toHaveBeenCalledTimes(1)
    })

    it('puts it at the right edge, with the title where the content starts', () => {
      render(page())

      expect(header()).toMatchObject({ justifyContent: 'space-between', paddingTop: 32, paddingLeft: 20, paddingRight: 42 })
      expect(header().position).toBeUndefined()
    })

    it('stands in the right corner of a landscape window', () => {
      setWindow(874, 402)
      render(page())

      expect(header()).toMatchObject({ position: 'absolute', top: 0, right: 0, paddingRight: 42 })
      expect(header().left).toBeUndefined()
      expect(renderedTexts()).toEqual(['Settings', 'section content'])
    })
  })

  it("letters its title in a game's own title style", () => {
    render(
      <Page title='Stats' titleStyle={LETTERING} onBack={jest.fn()} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )

    const title = (Text as jest.Mock).mock.calls.map((c) => c[0]).find((props) => props.children === 'Stats')
    expect(flatten(title.style)).toContainEqual({ fontFamily: 'AlphaSketch' })
  })

  it('invokes onBack exactly once when the back button fires', () => {
    const onBack = jest.fn()
    render(
      <Page title='History' onBack={onBack} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )

    ;(IconButton as jest.Mock).mock.calls[0][0].onPress()
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it("labels the back button 'Back' for screen readers by default, and accepts a backLabel", () => {
    render(
      <Page title='History' onBack={jest.fn()} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )
    render(
      <Page title='History' onBack={jest.fn()} insets={INSETS} backLabel='Menu'>
        <Text>content</Text>
      </Page>
    )

    expect((IconButton as jest.Mock).mock.calls.map((c) => c[0].accessibilityLabel)).toEqual(['Back', 'Menu'])
  })

  it('passes no hitSlop to the back button by default, and forwards an opted-in one, number or Insets', () => {
    const insetsSlop = { top: 4, bottom: 4, left: 4, right: 4 }
    render(
      <Page title='History' onBack={jest.fn()} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )
    render(
      <Page title='History' onBack={jest.fn()} insets={INSETS} hitSlop={4}>
        <Text>content</Text>
      </Page>
    )
    render(
      <Page title='History' onBack={jest.fn()} insets={INSETS} hitSlop={insetsSlop}>
        <Text>content</Text>
      </Page>
    )

    expect((IconButton as jest.Mock).mock.calls.map((c) => c[0].hitSlop)).toEqual([undefined, 4, insetsSlop])
  })

  it('omits the reset button entirely when onReset is not provided', () => {
    render(
      <Page title='History' onBack={jest.fn()} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )

    expect((Button as jest.Mock).mock.calls).toHaveLength(0)
  })

  it('opening the reset button shows the confirm dialog, and Reset invokes onReset then closes it', () => {
    const onReset = jest.fn()
    render(
      <Page title='History' onBack={jest.fn()} onReset={onReset} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )

    const resetTrigger = (Button as jest.Mock).mock.calls.find((c) => c[0].children === 'Reset')![0]
    act(() => resetTrigger.onPress())

    expect(renderedTexts()).toContain('Reset Everything?')

    // Cleared so the check below reads only what's drawn once it's closed.
    ;(Text as jest.Mock).mockClear()
    const confirmButton = (Button as jest.Mock).mock.calls.findLast((c) => c[0].children === 'Reset')![0]
    act(() => confirmButton.onPress())

    expect(onReset).toHaveBeenCalledTimes(1)
    expect(renderedTexts()).not.toContain('Reset Everything?')
  })

  it('Cancel dismisses the confirm dialog without invoking onReset', () => {
    const onReset = jest.fn()
    render(
      <Page title='History' onBack={jest.fn()} onReset={onReset} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )

    const resetTrigger = (Button as jest.Mock).mock.calls.find((c) => c[0].children === 'Reset')![0]
    act(() => resetTrigger.onPress())

    ;(Text as jest.Mock).mockClear()
    const cancelButton = (Button as jest.Mock).mock.calls.find((c) => c[0].children === 'Cancel')![0]
    act(() => cancelButton.onPress())

    expect(onReset).not.toHaveBeenCalled()
    expect(renderedTexts()).not.toContain('Reset Everything?')
  })

  // The confirm is a Portal over a View, not a Modal: a press it didn't take went to the screen's own listener under it, and closed the
  // screen with the confirm still up.
  it('Android back cancels the reset confirm without resetting or leaving the screen', () => {
    const onBack = jest.fn()
    const onReset = jest.fn()
    render(
      <Page title='History' onBack={onBack} onReset={onReset} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )

    const resetTrigger = (Button as jest.Mock).mock.calls.find((c) => c[0].children === 'Reset')![0]
    act(() => resetTrigger.onPress())
    expect(renderedTexts()).toContain('Reset Everything?')

    ;(Text as jest.Mock).mockClear()
    const handler = mockBackHandlerAdd.mock.calls.find(([event]) => event === 'hardwareBackPress')![1]
    let consumed = false
    act(() => {
      consumed = handler()
    })

    expect(consumed).toBe(true)
    expect(onReset).not.toHaveBeenCalled()
    expect(onBack).not.toHaveBeenCalled()
    expect(renderedTexts()).not.toContain('Reset Everything?')
  })

  it('accepts custom reset copy', () => {
    render(
      <Page title='History' onBack={jest.fn()} onReset={jest.fn()} resetLabel='Reset High Scores' resetConfirmTitle='Clear scores?' resetConfirmBody='Cannot be undone.' insets={INSETS}>
        <Text>content</Text>
      </Page>
    )

    const resetTrigger = (Button as jest.Mock).mock.calls.find((c) => c[0].children === 'Reset High Scores')![0]
    act(() => resetTrigger.onPress())
    expect(renderedTexts()).toContain('Clear scores?')
    expect(renderedTexts()).toContain('Cannot be undone.')
  })

  it('accepts fg/bg overrides in place of the dark-mode-derived defaults', () => {
    render(
      <Page title='History' onBack={jest.fn()} onReset={jest.fn()} insets={INSETS} fg='#123456' bg='#ABCDEF'>
        <Text>content</Text>
      </Page>
    )

    expect((IconButton as jest.Mock).mock.calls[0][0].iconColor).toBe('#123456')
    const titleProps = (Text as jest.Mock).mock.calls.find((c) => c[0].children === 'History')![0]
    expect([titleProps.style].flat().some((s: Record<string, unknown>) => s?.color === '#123456')).toBe(true)
    expect(viewStyles().some((entries) => entries.some((e) => e.backgroundColor === '#ABCDEF'))).toBe(true)
  })

  it("renders the reset trigger and the confirm dialog's Reset button with matching colors.danger/onDanger fills", () => {
    render(
      <Page title='History' onBack={jest.fn()} onReset={jest.fn()} insets={INSETS}>
        <Text>content</Text>
      </Page>
    )

    const resetTrigger = (Button as jest.Mock).mock.calls.find((c) => c[0].children === 'Reset')![0]
    act(() => resetTrigger.onPress())

    const confirmButton = (Button as jest.Mock).mock.calls.findLast((c) => c[0].children === 'Reset')![0]
    expect(confirmButton).not.toBe(resetTrigger)
    expect(resetTrigger.buttonColor).toBe(confirmButton.buttonColor)
    expect(resetTrigger.textColor).toBe(confirmButton.textColor)
  })
})
