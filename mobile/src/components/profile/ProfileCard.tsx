import { useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';

import { Card, selectedProps, T } from '@/src/components/ui';
import { useAccount } from '@/src/state/account';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

const AVATARS = ['👩‍🍳', '👨‍🍳', '🧑‍🍳', '🍅', '🫒', '🥖', '🌿', '🍋'];

export function ProfileCard() {
  const p = usePalette();
  const { profile, prefs, saved, cookLog, setProfile } = useStore();
  const { user } = useAccount();
  const [picking, setPicking] = useState(false);
  const name = profile.name || user?.name || '';
  const photo = !profile.avatar && user?.avatarUrl ? user.avatarUrl : null;

  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Pressable onPress={() => setPicking(!picking)} accessibilityRole="button" accessibilityLabel="Profil simgesini değiştir" aria-expanded={picking} style={({ pressed }) => ({ width: 72, height: 72, borderRadius: 36, backgroundColor: p.brandSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', opacity: pressed ? 0.8 : 1 })}>
          {photo ? <Image source={{ uri: photo }} style={{ width: 72, height: 72 }} /> : <T style={{ fontSize: 36, lineHeight: 48 }}>{profile.avatar || '👩‍🍳'}</T>}
        </Pressable>
        <View style={{ flex: 1 }}>
          <TextInput
            value={profile.name}
            onChangeText={(value) => setProfile({ name: value })}
            placeholder={user?.name || 'Adını yaz'}
            placeholderTextColor={p.inkMuted}
            accessibilityLabel="Adın"
            maxLength={30}
            style={{ minHeight: 48, fontFamily: font.display, fontSize: 22, color: p.ink, borderBottomWidth: 1, borderColor: p.line, outlineStyle: 'none' as never }}
          />
          <T v="small" muted style={{ marginTop: 4 }}>
            {name ? 'Sofranın sahibi' : 'İstersen adınla seslenelim'}
          </T>
        </View>
      </View>
      {picking ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {AVATARS.map((avatar) => (
            <Pressable
              key={avatar}
              onPress={() => {
                setProfile({ avatar });
                setPicking(false);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Simge ${avatar}`}
              {...selectedProps(profile.avatar === avatar)}
              style={{ width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: profile.avatar === avatar ? p.brand : p.line }}>
              <T style={{ fontSize: 24, lineHeight: 32 }}>{avatar}</T>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: p.line, paddingTop: 12 }}>
        {[
          [prefs.people, 'kişilik sofra'],
          [saved.length, 'kayıtlı tarif'],
          [cookLog.length, 'pişirme'],
        ].map(([value, label]) => (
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
