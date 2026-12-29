import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Field } from '@/src/components/parts';
import { Chip, IconButton, T } from '@/src/components/ui';
import { convertQty, defaultUnit, formatNumber, formatQty, parseNumber, parseQty, stepQty, unitChoices } from '@/src/engine';
import { capitalize } from '@/src/lib/recipes';
import { font, radius, usePalette } from '@/src/theme/tokens';

/** Miktar seçici: artı/eksi, virgüllü sayı, birim; "diğer" serbest yazı. Boş bırakılabilir. */
export function QtyEditor({ name, value, onChange }: { name: string; value: string; onChange: (quantity: string) => void }) {
  const p = usePalette();
  const parsed = parseQty(value);
  const [picked, setPicked] = useState<string | null>(null); // miktar boşken seçilen birim
  const [other, setOther] = useState(!!value && !parsed && parseNumber(value) === null);
  const [draft, setDraft] = useState<string | null>(null); // yazılmakta olan sayı ("1," gibi)
  const unit = parsed?.unit ?? picked ?? defaultUnit(name);
  const number = parsed ? formatNumber(parsed.value) : parseNumber(value) === null ? '' : value;
  const label = `${capitalize(name)} miktarı`;

  const write = (text: string) => {
    setDraft(text);
    const amount = parseNumber(text);
    if (amount !== null) onChange(formatQty(amount, unit));
    else if (!text.trim()) onChange('');
  };
  const step = (direction: 1 | -1) => {
    setDraft(null);
    onChange(stepQty(value, direction, unit));
  };
  const pick = (next: string) => {
    setOther(false);
    setDraft(null);
    setPicked(next);
    const amount = parsed?.value ?? parseNumber(value);
    if (amount === null) return;
    // g↔kg ve ml↔L çevrilir; başka birimde sayı aynı kalır.
    const converted = parsed ? convertQty(amount, parsed.unit, next) : null;
    onChange(formatQty(converted !== null && converted >= 0.01 ? converted : amount, next));
  };

  return (
    <View style={{ gap: 8 }}>
      {other ? (
        <Field accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={60} placeholder="yarım paket, bir tutam…" />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <IconButton icon="remove" tone="soft" label={`${label}: azalt`} disabled={!value} onPress={() => step(-1)} />
          <View style={[styles.box, { borderColor: p.chipBorder, backgroundColor: p.surface }]}>
            <TextInput accessibilityLabel={label} value={draft ?? number} onChangeText={write} onBlur={() => setDraft(null)} keyboardType="decimal-pad" inputMode="decimal" selectTextOnFocus maxLength={8} placeholder="—" placeholderTextColor={p.inkMuted} style={[styles.input, { color: p.ink }]} />
            <T muted>{unit}</T>
          </View>
          <IconButton icon="add" tone="soft" label={`${label}: artır`} onPress={() => step(1)} />
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {unitChoices(name, unit).map((item) => (
          <Chip key={item} label={item} selected={!other && unit === item} onPress={() => pick(item)} />
        ))}
        <Chip label="diğer" selected={other} onPress={() => setOther(true)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 12 },
  input: { width: 90, height: 46, textAlign: 'right', fontFamily: font.bold, fontSize: 20, outlineStyle: 'none' as never },
});
