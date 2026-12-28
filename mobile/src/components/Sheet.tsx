import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/src/components/ui';
import { usePalette } from '@/src/theme/tokens';

/**
 * Alttan açılan pencere. Web'de Modal; odağı içeride tutar ve Escape ile kapanır, telefonda geri tuşu kapatır.
 * İçerik uzunsa kendi içinde kayar. `footer` kaymayan alt bölümdür (ana düğme için).
 */
export function Sheet({ visible, onClose, title, children, footer }: { visible: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
        <Pressable onPress={onClose} accessible={false} tabIndex={-1} importantForAccessibility="no" style={[StyleSheet.absoluteFill, { backgroundColor: p.scrim }]} />
        <View accessibilityViewIsModal style={[styles.panel, { backgroundColor: p.surface, maxHeight: height * 0.88, paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.head}>
            <T v="h2" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </T>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Kapat" style={({ pressed }) => [styles.close, { backgroundColor: p.surfaceAlt, opacity: pressed ? 0.7 : 1 }]}>
              <Ionicons name="close" size={22} color={p.ink} />
            </Pressable>
          </View>
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  panel: { width: '100%', maxWidth: 520, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 24, paddingRight: 16, paddingBottom: 8 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingTop: 4, paddingBottom: 12 },
  footer: { paddingHorizontal: 24, paddingTop: 12 },
});
