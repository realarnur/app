import { router } from 'expo-router';
import { Award, Clock, Lock, RotateCcw, Scale, Wand2 } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassButton, GlassCard } from '@/components/glass';
import { Chip, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { DEFAULT_WEIGHTS, normaliseWeights } from '@/domain/ranking';
import { resetDemoData, useSettings } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';

const STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];

export default function AdminSettings() {
  const wide = useAdminWide();
  const s = useSettings();
  const w = s.ratingWeights;
  const n = normaliseWeights(w);

  return (
    <Screen title="Платформа баптаулары" back={!wide} width="wide">
      <SectionHeader title="Сабақтарды ашу ережелері" style={{ marginTop: 0 }} />
      <GlassCard>
        <Row gap={spacing.sm}>
          <Lock size={18} color={colors.accentStrong} />
          <Text variant="callout" weight="600">
            Әдепкі өту шегі (міндетті тест)
          </Text>
        </Row>
        <Row wrap style={{ marginTop: spacing.sm }}>
          {[60, 70, 75, 80, 85, 90].map((v) => (
            <Chip key={v} size="sm" label={`${v}%`} selected={s.unlockRules.defaultPassingScore === v} tone={s.unlockRules.defaultPassingScore === v ? 'accent' : 'neutral'} onPress={() => s.setUnlockRules({ defaultPassingScore: v })} />
          ))}
        </Row>
        <ToggleRow title="Алдыңғы сабақты аяқтау міндетті" value={s.unlockRules.requirePrevious} onChange={(v) => s.setUnlockRules({ requirePrevious: v })} />
        <ToggleRow title="Міндетті тесттен өту қажет" value={s.unlockRules.requireTest} onChange={(v) => s.setUnlockRules({ requireTest: v })} />
        <Notice tone="muted" style={{ marginTop: spacing.sm }} text="Мұғалім белгілеген ашылу уақыты әрқашан ескеріледі. Жеке сабақтың өту шегі әдепкі мәннен басым." />
      </GlassCard>

      <SectionHeader title="Рейтинг формуласы" />
      <GlassCard>
        <Row gap={spacing.sm}>
          <Scale size={18} color={colors.accentStrong} />
          <Text variant="callout" weight="600">
            Салмақтар (автоматты түрде 100%-ға келтіріледі)
          </Text>
        </Row>
        {(
          [
            ['test', 'Тест нәтижелері'],
            ['completion', 'Сабақтарды аяқтау'],
            ['consistency', 'Тұрақтылық'],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={{ marginTop: spacing.md }}>
            <Text variant="caption" tone="secondary" weight="600">
              {label} · {Math.round(n[key] * 100)}%
            </Text>
            <Row wrap style={{ marginTop: spacing.xs }}>
              {STEPS.map((v) => (
                <Chip key={v} size="sm" label={`${Math.round(v * 100)}`} selected={Math.abs(w[key] - v) < 0.001} tone={Math.abs(w[key] - v) < 0.001 ? 'accent' : 'neutral'} onPress={() => s.setRatingWeights({ ...w, [key]: v })} />
              ))}
            </Row>
          </View>
        ))}
        <GlassButton title="Әдепкі 50/30/20" size="sm" variant="ghost" style={{ alignSelf: 'flex-start', marginTop: spacing.md }} onPress={() => s.setRatingWeights(DEFAULT_WEIGHTS)} />
      </GlassCard>

      <SectionHeader title="Сертификат ережелері" />
      <GlassCard>
        <Row gap={spacing.sm}>
          <Award size={18} color={colors.accentStrong} />
          <Text variant="callout" weight="600">
            Курсты аяқтау шегі
          </Text>
        </Row>
        <Row wrap style={{ marginTop: spacing.sm }}>
          {[80, 90, 100].map((v) => (
            <Chip key={v} size="sm" label={`${v}%`} selected={s.certRules.minCompletion === v} tone={s.certRules.minCompletion === v ? 'accent' : 'neutral'} onPress={() => s.setCertRules({ minCompletion: v })} />
          ))}
        </Row>
        <Text variant="callout" weight="600" style={{ marginTop: spacing.md }}>
          ҰБТ сынағының ең төменгі нәтижесі
        </Text>
        <Row wrap style={{ marginTop: spacing.sm }}>
          {[60, 70, 80].map((v) => (
            <Chip key={v} size="sm" label={`${v}%`} selected={s.certRules.minFinalScore === v} tone={s.certRules.minFinalScore === v ? 'accent' : 'neutral'} onPress={() => s.setCertRules({ minFinalScore: v })} />
          ))}
        </Row>
      </GlassCard>

      <SectionHeader title="Демо құралдары" />
      <GlassCard padding={spacing.sm}>
        <ListRow title="Уақыт симуляциясы және рөл ауыстыру" icon={Clock} chevron onPress={() => router.push('/demo')} />
        <ListRow title="ҰБТ сынақ тестінің баптаулары" icon={Wand2} chevron onPress={() => router.push('/admin/tests')} />
        <ListRow
          title="Демо деректерін қалпына келтіру"
          subtitle="Барлық контент, пайдаланушылар және прогресс бастапқы күйге оралады"
          icon={RotateCcw}
          destructive
          onPress={async () => {
            if (await confirm({ title: 'Қалпына келтіру', message: 'Барлық өзгерістер жойылады. Жалғастырасыз ба?', confirmLabel: 'Қалпына келтіру', destructive: true })) {
              resetDemoData();
              toast('Демо деректері қалпына келтірілді', 'success');
            }
          }}
        />
      </GlassCard>
    </Screen>
  );
}
