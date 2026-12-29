import { Text, View } from 'react-native';

/** Süs emojisi: ekran okuyucu okumaz, anlamı her zaman yanındaki yazı taşır. */
export function Emoji({ children, size = 22 }: { children: string; size?: number }) {
  return (
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text allowFontScaling={false} style={{ fontSize: size, lineHeight: Math.round(size * 1.3), textAlign: 'center' }}>
        {children}
      </Text>
    </View>
  );
}

/** Emojiyi yuvarlak, açık renkli bir yuvaya oturtur. */
export function EmojiBadge({ emoji, size = 40, bg }: { emoji: string; size?: number; bg: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Emoji size={Math.round(size * 0.55)}>{emoji}</Emoji>
    </View>
  );
}
