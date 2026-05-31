import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { NEO, brutalCardBase, brutalShadow } from '../theme/neoBrutal';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  /** Card fill color */
  color?: string;
  /** Smaller hard shadow */
  shadowSm?: boolean;
  noPadding?: boolean;
};

export const BrutalCard: React.FC<Props> = ({
  children,
  style,
  color = NEO.white,
  shadowSm,
  noPadding,
}) => (
  <View
    style={[
      brutalCardBase,
      shadowSm ? brutalShadow(3) : null,
      { backgroundColor: color },
      noPadding ? styles.noPad : styles.pad,
      style,
    ]}
  >
    {children}
  </View>
);

const styles = StyleSheet.create({
  pad: { padding: 16 },
  noPad: { padding: 0 },
});
