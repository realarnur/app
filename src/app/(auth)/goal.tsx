import { router } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { GOALS } from '@/data/goals';
import React, { useState } from 'react';
import { View } from 'react-native';
import { GlassButton, GlassCard, GlassIconButton } from '@/components/glass';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { updateStudentBasics } from '@/services/accounts';
import { useCurrentUserId, useSession } from '@/store';
import type { GoalId } from '@/types/models';
import { colors, spacing } from '@/theme/tokens';

export default function Goal() {
  const userId = useCurrentUserId();
  const setStage = useSession((s) => s.setStage);
  const [goal, setGoal] = useState<GoalId>('grant');
  const [target, setTarget] = useState(16);

  return (
    <Screen title="Мақсатыңыз" subtitle="2/3 · Жоспарды мақсатқа сай бейімдейміз" back={false}>
      <View style={{ gap: spacing.md }}>
        {GOALS.map((g) => {
          const Icon = g.icon;
          const active = g.id === goal;
          return (
            <GlassCard key={g.id} variant={active ? 'accent' : 'translucent'} onPress={() => setGoal(g.id)} accessibilityLabel={g.title}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? 'rgba(255,255,255,0.18)' : 'rgba(121,85,233,0.18)' }}>
                  <Icon size={20} color={active ? '#fff' : colors.lavender} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="callout" weight="700">
                    {g.title}
                  </Text>
                  <Text variant="caption" tone={active ? 'primary' : 'secondary'} style={{ marginTop: 2 }}>
                    {g.text}
                  </Text>
                </View>
              </View>
            </GlassCard>
          );
        })}
      </View>
      <GlassCard variant="glass" style={{ marginTop: spacing.xl }}>
        <Text variant="callout" weight="700">
          Тарих бойынша мақсатты балл
        </Text>
        <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
          Демо шкала: 20 балдан (ресми ҰБТ форматы емес)
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl, marginTop: spacing.lg }}>
          <GlassIconButton icon={Minus} label="Азайту" onPress={() => setTarget((t) => Math.max(5, t - 1))} />
          <Text variant="hero" accessibilityLiveRegion="polite">
            {target}
            <Text variant="h3" tone="secondary">
              {' '}/ 20
            </Text>
          </Text>
          <GlassIconButton icon={Plus} label="Көбейту" onPress={() => setTarget((t) => Math.min(20, t + 1))} />
        </View>
      </GlassCard>
      <GlassButton
        title="Бастапқы деңгейді анықтау"
        size="lg"
        full
        style={{ marginTop: spacing.xxl }}
        testID="goal-submit"
        onPress={() => {
          updateStudentBasics(userId, { goal, targetScore: target });
          setStage('assessment');
          router.replace('/assessment');
        }}
      />
    </Screen>
  );
}
