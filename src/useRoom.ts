import { useCallback, useState } from 'react'
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native'

interface Room {
  width: number
  height: number
}

// The room a page has, and the onLayout to put on its outer box: the window's, or the page's own where its host puts it in a column
// narrower than that. Sized from the window alone, a page in HexFleet's 720 column kept so much clear at each side of a 1440 window that
// its fields were a letter wide (2027-01-01). A page that fills the window goes by the window.
export function useRoom(): { room: Room; onLayout: (e: LayoutChangeEvent) => void } {
  const window = useWindowDimensions()
  const [page, setPage] = useState<Room | null>(null)
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout
    // A hidden screen can report no size at all.
    if (width > 0 && height > 0) setPage((was) => (was?.width === width && was.height === height ? was : { width, height }))
  }, [])
  // Compared here and not as the page is measured: a browser's window growing measures the page before it says its own new size, and a
  // column that had just filled the old one was never measured again. A point of rounding isn't a column.
  return { room: page && page.width < window.width - 1 ? page : window, onLayout }
}
