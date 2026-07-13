import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Retro80sRasterBorderRing } from './Retro80sRasterBorderRing';

type Props = {
  photoDiameter?: number;
  avatarUrl?: string | null;
  showInnerAvatar?: boolean;
  animate?: boolean;
};

/**
 * Retro 80s legendary border preview — bundled PNG ring around avatar photo.
 */
export function Retro80sBorderPreview({
  photoDiameter = 68,
  avatarUrl,
  showInnerAvatar = true,
  animate = true,
}: Props) {
  return (
    <View style={styles.wrap}>
      <Retro80sRasterBorderRing
        photoDiameter={photoDiameter}
        avatarUrl={avatarUrl}
        showPlaceholder={showInnerAvatar}
        animate={animate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
