import type { ImageSourcePropType, ImageStyle } from 'react-native';

export type DhamImageKey = 'yamunotri' | 'gangotri' | 'kedarnath' | 'badrinath';

/** Bundled shrine photos (cropped in UI via cover + focal offsets) */
export const DHAM_IMAGES: Record<DhamImageKey, ImageSourcePropType> = {
  yamunotri: require('../../assets/dhams/yamunotri.png'),
  gangotri: require('../../assets/dhams/gangotri.png'),
  kedarnath: require('../../assets/dhams/kedarnath.png'),
  badrinath: require('../../assets/dhams/badrinath.png'),
};

/** Per-dham crop focus inside the dashboard tile (cover crop) */
export const DHAM_IMAGE_CROP: Record<DhamImageKey, ImageStyle> = {
  yamunotri: { transform: [{ scale: 1.35 }], marginTop: -8 },
  gangotri: { transform: [{ scale: 1.12 }] },
  kedarnath: { transform: [{ scale: 1.08 }] },
  badrinath: { transform: [{ scale: 1.05 }] },
};
