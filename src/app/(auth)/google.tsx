import { router } from 'expo-router';
import { CircleUserRound, UserPlus } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GlassCard } from '@/components/glass';
import { Avatar, DemoBadge, Divider, ListRow, Notice } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { DEMO_STUDENT_ID } from '@/data/people';
import { createStudentAccount } from '@/services/accounts';
import { useSession } from '@/store';
import { colors, spacing } from '@/theme/tokens';

/** Simulated Google account chooser — no network call, no real Google account. */
export default function GoogleSim() {
  const signIn = useSession((s) => s.signIn);
  const [busy, setBusy] = useState(false);

  const picked = useRef(false);

  const pick = (existing: boolean) => {
    // A second tap while «signing in» would create a second account.
    if (picked.current) return;
    picked.current = true;
    setBusy(true);
    setTimeout(() => {
      if (existing) {
        signIn(DEMO_STUDENT_ID, 'student', 'google');
        router.replace('/home');
      } else {
        const id = createStudentAccount({ fullName: '' });
        signIn(id, 'student', 'google', 'profile');
        router.replace('/profile-setup');
      }
    }, 600);
  };

  return (
    <Screen title="Google арқылы кіру" subtitle="Аккаунтты таңдаңыз">
      <View style={{ flexDirection: 'row', marginBottom: spacing.lg }}>
        <DemoBadge label="Симуляция · нақты Google қосылмаған" />
      </View>
      <GlassCard variant="glass">
        <ListRow
          left={<Avatar name="Аружан Серікова" color={colors.accent} />}
          title="Аружан Серікова"
          subtitle="aruzhan.demo@example.com · бар демо-профиль"
          onPress={() => pick(true)}
        />
        <Divider inset={52} />
        <ListRow icon={UserPlus} title="Басқа аккаунт" subtitle="new.student@example.com · жаңа профиль жасау" onPress={() => pick(false)} />
      </GlassCard>
      {busy ? (
        <View style={{ alignItems: 'center', marginTop: spacing.xl, gap: spacing.sm }}>
          <ActivityIndicator color={colors.accent} />
          <Text variant="caption" tone="secondary">
            Кіру симуляциясы…
          </Text>
        </View>
      ) : null}
      <Notice
        icon={CircleUserRound}
        style={{ marginTop: spacing.xl }}
        text="Бұл экран Google OAuth ағынын көрсету үшін ғана. Өндірістік нұсқада OAuth токені серверде тексеріледі; клиентте құпия кілттер сақталмайды."
      />
    </Screen>
  );
}
