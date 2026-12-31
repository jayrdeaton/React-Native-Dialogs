import { StyleSheet, View } from 'react-native'
import { Icon } from 'react-native-paper'

export interface SettingIconProps {
  source: string
  color: string
  containerColor: string
}

// The colored badge at the front of a settings row: the icon on its own container color. An on/off row is tertiary while on and the
// surface's variant while off; secondary is for a row that opens something. @rific/feedback-press's SettingsToggle draws the same badge
// for its own rows, so the two should change together.
export function SettingIcon({ source, color, containerColor }: SettingIconProps) {
  return (
    <View style={[styles.badge, { backgroundColor: containerColor }]}>
      <Icon source={source} size={18} color={color} />
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    borderRadius: 10,
    height: 36,
    justifyContent: 'center',
    width: 36
  }
})
