import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { TextButton } from '@/src/components/parts';
import { T } from '@/src/components/ui';
import { upcomingPrep } from '@/src/engine';
import type { PrepTask } from '@/src/engine';
import { dayName } from '@/src/lib/dates';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

/**
 * Akşamdan hazırlık. `tonight`: yalnız bu akşam yapılacaklar (ana sayfa); değilse yaklaşan günlerin hepsi.
 * Bildirim yoktur; kart yalnız ekrana bakınca görünür.
 */
export function PrepCard({ today, tonight = false }: { today: string; tonight?: boolean }) {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const tasks = useMemo(() => upcomingPrep({ recipes: s.recipes, plan: s.plan, pantry: s.pantry, today, people: s.prefs.people, peopleByDay: s.mealPeople }), [s.recipes, s.plan, s.pantry, today, s.prefs.people, s.mealPeople]);
  const shown = tonight ? tasks.filter((task) => task.due === today) : tasks;
  const later = tasks.filter((task) => task.due !== today && !s.prepDone.includes(task.id)).length;
  if (!shown.length && !later) return null;
  const groups = [...new Set(shown.map((task) => task.due))].sort();

  return (
    <View style={{ padding: 16, borderRadius: 24, backgroundColor: p.brandSoft, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name="moon-outline" size={20} color={p.brandDark} />
        <T v="h3" accessibilityRole="header" color={p.brandDark} style={{ flex: 1 }}>
          Akşamdan hazırlık
        </T>
      </View>
      {groups.map((due) => (
        <View key={due}>
          {tonight ? null : (
            <T v="label" color={p.brandDark} style={{ marginTop: 10 }}>
              {due === today ? 'Bu akşam' : `${dayName(due)} akşamı`}
            </T>
          )}
          {shown.filter((task) => task.due === due).map((task) => (
            <Row key={task.id} task={task} done={s.prepDone.includes(task.id)} onPress={() => s.togglePrep(task.id)} />
          ))}
        </View>
      ))}
      {tonight && later ? (
        <View>
          {shown.length ? null : (
            <T v="small" color={p.brandDark}>
              Bu akşamlık iş yok.
            </T>
          )}
          <TextButton label={`Sonraki günler için ${later} iş: Haftam`} icon="calendar-outline" onPress={() => router.push('/hafta')} />
        </View>
      ) : null}
    </View>
  );
}

function Row({ task, done, onPress }: { task: PrepTask; done: boolean; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" aria-checked={done} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, minHeight: 52, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={done ? 'checkbox' : 'square-outline'} size={22} color={p.brandDark} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <T color={p.brandDark} style={{ fontFamily: font.semi, fontSize: 15, lineHeight: 21, textDecorationLine: done ? 'line-through' : 'none' }}>
          {task.title}
        </T>
        <T v="tiny" color={p.brandDark}>{`${dayName(task.mealDate)}: ${task.dish}${task.optional ? ' · istersen' : ''}`}</T>
        {done ? null : (
          <T v="small" color={p.brandDark}>
            {task.note}
          </T>
        )}
      </View>
    </Pressable>
  );
}
