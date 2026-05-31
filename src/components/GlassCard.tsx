import React from 'react';
import { ViewStyle } from 'react-native';
import { BrutalCard } from './BrutalCard';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  intensity?: number;
  tint?: 'light' | 'dark' | 'default';
  color?: string;
};

/** App-wide cards use neo-brutalism (legacy name kept for compatibility). */
export const GlassCard: React.FC<Props> = ({ children, style, color }) => (
  <BrutalCard style={style} color={color}>
    {children}
  </BrutalCard>
);
