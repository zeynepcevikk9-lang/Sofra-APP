import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Notice, TextButton } from '@/src/components/parts';
import { menuRecipes } from '@/src/components/MenuCard';
import { Button, IconButton, T } from '@/src/components/ui';
import { cookSchedule, formatClock, parseClock, prepActions, scheduleNow } from '@/src/engine';
import type { CookSchedule, Menu, Recipe, ScheduleStep } from '@/src/engine';
import { dayName } from '@/src/lib/dates';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export const DEFAULT_MEAL_TIME = '19:30';

const READY_BEFORE: Partial<Record<Recipe['role'], number>> = { salata: 10, tatli: 45 };

/** Saat ve dakika: gece yarısından bu yana dakika; 20 saniyede bir yenilenir. */
function useNowMinutes() {
  const read = () => new Date().getHours() * 60 + new Date().getMinutes();
  const [now, setNow] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setNow(read()), 20_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const span = (minutes: number) => (minutes < 60 ? `${minutes} dk` : `${Math.floor(minutes / 60)} sa${minutes % 60 ? ` ${minutes % 60} dk` : ''}`);
const at = (minutes: number) => `${formatClock(minutes)}${minutes < 0 ? ' (bir gün önce)' : ''}`;

/**
 * Yemek saatinden geriye pişirme akışı. Yalnız `store.ready` iken çizilir.
 * `collapsed`: adım listesi düğmeyle açılır. `onLeave`: pişirme ekranına geçmeden önce (alt pencereyi kapatmak için).
 */
export function SofraSaati({ day, today, menu, collapsed = false, onLeave }: { day: string; today: string; menu: Menu; collapsed?: boolean; onLeave?: () => void }) {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const now = useNowMinutes();
  const [open, setOpen] = useState(!collapsed);
  const time = s.mealTimes[day] ?? DEFAULT_MEAL_TIME;
  const dishes = menuRecipes(menu);
  const key = menu.dishes.join();
  const schedule = useMemo(
    () => cookSchedule(menuRecipes({ dishes: key.split(',') }).map((recipe) => ({ recipe, readyBefore: READY_BEFORE[recipe.role] ?? 5 })), time),
    [key, time],
  );
  if (!schedule) return null;

  const live = day === today ? scheduleNow(schedule, now) : null;
  const serve = parseClock(time)!;
  const step = (delta: number) => s.setMealTime(day, formatClock(serve + delta));
  const pending = dishes.flatMap((recipe) => prepActions(recipe, s.pantry, s.mealPeople[day] ?? s.prefs.people).map((action) => ({ ...action, id: `${day}|${recipe.id}|${action.kind}` }))).filter((action) => !action.optional && !s.prepDone.includes(action.id));
  const cook = (target: ScheduleStep) => {
    onLeave?.();
    router.push({ pathname: '/pisir', params: { id: target.recipeId, adim: String(target.index), people: String(s.mealPeople[day] ?? s.prefs.people) } });
  };
  const target = live?.current ?? live?.waiting[0] ?? live?.next ?? schedule.steps[0];
  // Başlamak için geç kalındıysa: şimdi başlansa sofra en erken kaçta kurulur (çeyrek saate yuvarlanır).
  const late = live && now > schedule.start + 5 && schedule.start >= 0;
  const earliest = Math.ceil((now + serve - schedule.start) / 15) * 15;
  const over = live?.phase === 'done'; // yemek saati geçti: geçmiş saatleri listeleme

  return (
    <View style={{ gap: 14, padding: 16, borderRadius: 24, backgroundColor: p.surface, borderWidth: 1, borderColor: p.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <T v="h2" accessibilityRole="header">
            Sofra Saati
          </T>
          <T v="small" muted>
            Kaçta yiyeceksiniz?
          </T>
        </View>
        <IconButton icon="remove" tone="soft" label="Yemek saatini 15 dakika erkene al" onPress={() => step(-15)} />
        <T v="h2" accessibilityLiveRegion="polite" accessibilityLabel={`Yemek saati ${time}`} style={{ minWidth: 62, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
          {time}
        </T>
        <IconButton icon="add" tone="soft" label="Yemek saatini 15 dakika ileri al" onPress={() => step(15)} />
      </View>

      {live ? (
        <NowLine schedule={schedule} live={live} now={now} />
      ) : (
        <View style={{ padding: 14, borderRadius: radius.lg, backgroundColor: p.brandSoft }}>
          <T color={p.brandDark} style={{ fontFamily: font.semi }}>{`${dayName(day)} ${at(schedule.start)} gibi başla (yaklaşık ${span(schedule.serve - schedule.start)}).`}</T>
        </View>
      )}

      {over && earliest < 1440 ? <TextButton icon="time-outline" label={`Saati ${formatClock(earliest)} yap`} onPress={() => s.setMealTime(day, formatClock(earliest))} /> : null}

      {late && !over && earliest > serve && earliest < 1440 ? (
        <View>
          <T v="small" muted>{`Henüz başlamadıysan bu saate yetişmeyebilir.`}</T>
          <TextButton icon="time-outline" label={`Saati ${formatClock(earliest)} yap`} onPress={() => s.setMealTime(day, formatClock(earliest))} />
        </View>
      ) : null}

      {pending.length ? (
        <Notice icon="moon-outline" tone="warm">
          {pending.map((action) => (
            <View key={action.id}>
              <T style={{ fontSize: 15, lineHeight: 22 }}>{`${action.dish} bir gün önceden iş istiyor. ${action.title}.`}</T>
              <TextButton icon="checkmark" label="Yaptım" onPress={() => s.togglePrep(action.id)} />
            </View>
          ))}
        </Notice>
      ) : null}

      {over ? null : (
      <View style={{ gap: 4 }}>
        {[...schedule.dishes].sort((a, b) => a.start - b.start).map((dish) => (
          <View key={dish.recipeId} style={{ flexDirection: 'row', gap: 12 }}>
            <T v="small" color={p.brandDark} style={{ width: 44, fontFamily: font.bold }}>
              {formatClock(dish.start)}
            </T>
            <T v="small" style={{ flex: 1 }}>{`${dish.title}: başla`}</T>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <T v="small" color={p.brandDark} style={{ width: 44, fontFamily: font.bold }}>
            {time}
          </T>
          <T v="small" style={{ flex: 1, fontFamily: font.semi }}>
            Sofra
          </T>
        </View>
      </View>
      )}

      {schedule.warnings.map((warning) => (
        <Notice key={warning} icon="flame-outline" tone="warm">
          {warning}
        </Notice>
      ))}

      {day === today && !over ? <Button label={live?.phase === 'cooking' ? 'Pişirme ekranında aç' : 'Pişirmeye başla'} icon="flame-outline" onPress={() => cook(target)} /> : null}
      {collapsed && !over ? <TextButton icon={open ? 'chevron-up' : 'chevron-down'} label={open ? 'Akışı gizle' : 'Adım adım akışı gör'} onPress={() => setOpen(!open)} style={{ alignSelf: 'center' }} /> : null}
      {open && !over ? <StepList schedule={schedule} now={live ? now : null} onPress={cook} /> : null}
      <T v="tiny" muted>
        Saatler yaklaşık: tarifler henüz taslak. Tek kişi pişiriyor diye hesapladık; ocakta ya da fırında bekleyen işlerin arasına başka iş koyduk.
      </T>
    </View>
  );
}

function NowLine({ schedule, live, now }: { schedule: CookSchedule; live: ReturnType<typeof scheduleNow>; now: number }) {
  const p = usePalette();
  const { current, waiting, next, phase } = live;
  const upcoming = next ? `Sıradaki ${formatClock(next.start)} (${span(next.start - now)} sonra): ${next.title}.` : `Sofra ${formatClock(schedule.serve)}.`;
  const [title, text] =
    phase === 'done'
      ? ['Şimdi: sofra saati', 'Bugünün yemek saati geçti. Daha geç yiyeceksen saati ileri al, yarın için Planım sekmesinden bak.']
      : phase === 'before'
        ? ['Şimdi: vaktin var', `${at(schedule.start)} gibi ${schedule.steps[0].title} ile başla (${span(schedule.start - now)} sonra).`]
        : current
          ? [`Şimdi: ${current.title}`, current.text]
          : waiting.length
            ? [`Şimdi: bekle · ${waiting.map((step) => step.title).join(', ')}`, `${waiting[0].text} ${upcoming}`]
            : ['Şimdi: kısa bir ara', upcoming];
  return (
    <View accessibilityLiveRegion="polite" style={{ padding: 14, gap: 4, borderRadius: radius.lg, backgroundColor: p.brandSoft }}>
      <T color={p.brandDark} style={{ fontFamily: font.bold }}>
        {title}
      </T>
      <T color={p.brandDark} style={{ fontSize: 15, lineHeight: 22 }}>
        {text}
      </T>
      {current && waiting.length ? <T v="small" color={p.brandDark}>{`Bu arada kendi pişen: ${waiting.map((step) => step.title).join(', ')}.`}</T> : null}
    </View>
  );
}

/** Saat sıralı adımlar. `now` verilirse geçenler soluk, süren vurgulu. */
export function StepList({ schedule, now, onPress }: { schedule: CookSchedule; now: number | null; onPress: (step: ScheduleStep) => void }) {
  const p = usePalette();
  return (
    <View>
      {schedule.steps.map((step) => {
        const running = now !== null && step.start <= now && now < step.end;
        const past = now !== null && step.end <= now;
        const color = past ? p.inkMuted : p.ink;
        const idle = step.end - step.handsEnd;
        return (
          <Pressable
            key={`${step.recipeId}-${step.index}`}
            onPress={() => onPress(step)}
            accessibilityRole="button"
            accessibilityHint="Pişirme ekranında bu adımı açar"
            style={({ pressed }) => ({ flexDirection: 'row', gap: 12, minHeight: 56, paddingVertical: 10, borderTopWidth: 1, borderTopColor: p.line, opacity: pressed ? 0.6 : 1 })}>
            <T v="small" color={running ? p.accentInk : past ? p.inkMuted : p.brandDark} style={{ width: 44, fontFamily: font.bold }}>
              {formatClock(step.start)}
            </T>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="tiny" color={running ? p.accentInk : p.inkMuted}>{`${running ? 'Sürüyor · ' : ''}${step.title}`}</T>
              <T v="small" color={color}>
                {step.text}
              </T>
              <T v="tiny" muted>
                {[`yaklaşık ${span(step.end - step.start)}`, idle >= 5 ? `${span(idle)} kendi pişer` : null, step.oven ? `fırın ${step.oven}°` : null].filter(Boolean).join(' · ')}
              </T>
            </View>
            <Ionicons name="chevron-forward" size={16} color={p.inkMuted} style={{ alignSelf: 'center' }} />
          </Pressable>
        );
      })}
    </View>
  );
}
