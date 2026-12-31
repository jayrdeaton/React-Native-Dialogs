import { useAutoPaperTheme } from '@rific/auto-paper'
import { TouchableRipple } from '@rific/feedback-press'
import { StyleSheet, View } from 'react-native'
import { Icon, Text } from 'react-native-paper'

import { SettingIcon } from '../SettingIcon'

export interface SettingsRowProps {
  // Any react-native-paper Icon `source` name.
  icon: string
  label: string
  // One line under the label. A screen reader reads it after the label.
  caption?: string
  onPress: () => void
  // The row leaves the app for a web page: it's a link to a screen reader, and an icon at its end says so.
  external?: boolean
}

// A settings row that opens something, in the look of @rific/feedback-press's SettingsToggle, so the two sit in one list. Its badge is
// secondary, where a toggle's is tertiary while it's on.
export function SettingsRow({ icon, label, caption, onPress, external = false }: SettingsRowProps) {
  const { colors } = useAutoPaperTheme()
  return (
    <TouchableRipple onPress={onPress} style={styles.row} accessibilityRole={external ? 'link' : 'button'} accessibilityLabel={caption ? `${label}, ${caption}` : label} {...(external && { accessibilityHint: 'Opens in your browser' })}>
      <View style={styles.content}>
        <SettingIcon source={icon} color={colors.secondary} containerColor={colors.secondaryContainer} />
        <View style={external ? styles.fill : styles.text}>
          <Text variant='bodyLarge' style={{ color: colors.onSurface }}>
            {label}
          </Text>
          {caption ? (
            <Text variant='bodySmall' numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>
              {caption}
            </Text>
          ) : null}
        </View>
        {external && <Icon source='open-in-new' size={18} color={colors.onSurfaceVariant} />}
      </View>
    </TouchableRipple>
  )
}

// How far a row reaches past its icon and its words on each side, SettingsToggle's own: the press and hover highlight has room around the
// icon, while the icon stays lined up with the section labels. The parent needs that much side padding for it to reach into.
const ROW_REACH = 12

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12
  },
  // Fills the row, so the icon that says it leaves the app stands at the row's end.
  fill: {
    flex: 1
  },
  row: {
    borderRadius: 12,
    marginHorizontal: -ROW_REACH,
    overflow: 'hidden',
    paddingHorizontal: ROW_REACH,
    paddingVertical: 10
  },
  text: {
    flexShrink: 1
  }
})
