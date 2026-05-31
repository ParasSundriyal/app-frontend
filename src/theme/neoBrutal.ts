import { ViewStyle } from 'react-native';

/** Neo-brutalism design tokens */
export const NEO = {
  ink: '#0A0A0A',
  bg: '#FFF8E7',
  bgAlt: '#FFE566',
  white: '#FFFFFF',
  mint: '#7CF0C8',
  sky: '#7EC8FF',
  peach: '#FFB088',
  coral: '#FF6B6B',
  lavender: '#C9A7FF',
  lime: '#B8F500',
  saffron: '#FF9F1C',
  forest: '#0D9488',
  text: '#0A0A0A',
  textSub: '#3D3D3D',
  textHint: '#6B6B6B',
  borderWidth: 3,
  radius: 14,
  radiusSm: 10,
  shadowOffset: 5,
} as const;

export function brutalShadow(offset: number = NEO.shadowOffset): ViewStyle {
  return {
    shadowColor: NEO.ink,
    shadowOffset: { width: offset, height: offset },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: Math.max(4, offset),
  };
}

export const brutalCardBase: ViewStyle = {
  backgroundColor: NEO.white,
  borderWidth: NEO.borderWidth,
  borderColor: NEO.ink,
  borderRadius: NEO.radius,
  ...brutalShadow(),
};

export const brutalPressed: ViewStyle = {
  transform: [{ translateX: 2 }, { translateY: 2 }],
  shadowOffset: { width: 2, height: 2 },
};
