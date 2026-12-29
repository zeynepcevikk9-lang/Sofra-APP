import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';

import { Card, selectedProps, T } from '@/src/components/ui';
import type { IconName } from '@/src/components/ui';
import { useAccount } from '@/src/state/account';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

// Kayıtta simge adı durur; eski sürümün kaydettiği başka bir değer varsa varsayılan gösterilir.
const AVATARS: { icon: IconName; label: string }[] = [
  { icon: 'person-outline', label: 'kişi' },
  { icon: 'restaurant-outline', label: 'çatal bıçak' },
  { icon: 'cafe-outline', label: 'fincan' },
  { icon: 'leaf-outline', label: 'yaprak' },
  { icon: 'nutrition-outline', label: 'elma' },
  { icon: 'pizza-outline', label: 'pizza' },
  { icon: 'fish-outline', label: 'balık' },
  { icon: 'ice-cream-outline', label: 'dondurma' },
];

export function ProfileCard() {
  const p = usePalette();
  const { profile, prefs, saved, cookLog, setProfile } = useStore();
  const { user } = useAccount();
  const [picking, setPicking] = useState(false);
  const photo = !profile.avatar && user?.avatarUrl ? user.avatarUrl : null;

  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Pressable onPress={() => setPicking(!picking)} accessibilityRole="button" accessibilityLabel="Profil simgesini değiştir" aria-expanded={picking} style={({ pressed }) => ({ width: 72, height: 72, borderRadius: 36, backgroundColor: p.surfaceAlt, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', opacity: pressed ? 0.8 : 1 })}>
          {photo ? <Image source={{ uri: photo }} style={{ width: 72, height: 72 }} /> : <Ionicons name={AVATARS.find((a) => a.icon === profile.avatar)?.icon ?? 'person-outline'} size={32} color={p.ink} />}
        </Pressable>
        <View style={{ flex: 1 }}>
          <TextInput
            value={profile.name}
            onChangeText={(value) => setProfile({ name: value })}
            placeholder={user?.name || 'Adını yaz'}
            placeholderTextColor={p.inkMuted}
            accessibilityLabel="Adın"
            maxLength={30}
            style={{ minHeight: 48, fontFamily: font.bold, fontSize: 18, color: p.ink, borderBottomWidth: 1, borderColor: p.line, outlineStyle: 'none' as never }}
          />
        </View>
      </View>
      {picking ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {AVATARS.map(({ icon: avatar, label }) => (
            <Pressable
              key={avatar}
              onPress={() => {
                setProfile({ avatar });
                setPicking(false);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Simge: ${label}`}
              {...selectedProps(profile.avatar === avatar)}
              style={{ width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: profile.avatar === avatar ? p.brand : p.line }}>
              <Ionicons name={avatar} size={24} color={p.ink} />
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: p.line, paddingTop: 12 }}>
        {[
          [prefs.people, 'kişilik sofra'],
          [saved.length, 'kayıtlı tarif'],
          [cookLog.length, 'pişirme'],
        ]
          .filter(([value]) => value)
          .map(([value, label]) => (
          <View key={label} style={{ flex: 1, alignItems: 'center' }}>
            <T v="h2">{value}</T>
            <T v="tiny" muted>
              {label}
            </T>
          </View>
        ))}
      </View>
    </Card>
  );
}
