import { router } from 'expo-router';
import { GraduationCap, Phone, Shield, Users } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { GlassButton, GlassCard } from '@/components/glass';
import { LogoMark, Wordmark } from '@/components/illustrations/Logo';
import { DemoBadge, ListRow, Notice, Divider } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { DEMO_ACCOUNTS, homeFor } from '@/services/auth';
import { useSession } from '@/store';
import { colors, spacing } from '@/theme/tokens';

const roleIcon = { student: GraduationCap, teacher: Users, admin: Shield } as const;

export default function Welcome() {
  const switchRole = useSession((s) => s.switchRole);
  return (
    <Screen noHeader>
      <Animated.View entering={FadeInDown.duration(500)} style={styles.hero}>
        <LogoMark size={92} />
        <View style={{ marginTop: spacing.lg }}>
          <Wordmark />
        </View>
        <Text variant="body" tone="secondary" align="center" style={{ marginTop: spacing.sm }}>
          Біліміңді жаңа деңгейге көтер
        </Text>
        <Text variant="callout" tone="muted" align="center" style={{ marginTop: spacing.lg, maxWidth: 360 }}>
          Қазақстан тарихы пәнінен ҰБТ-ға дайындалуға арналған толыққанды оқу платформасы.
        </Text>
      </Animated.View>

      <View style={{ gap: spacing.md }}>
        <GlassButton title="Телефон нөмірімен кіру" icon={Phone} size="lg" full onPress={() => router.push('/phone')} testID="login-phone" />
        <GlassButton title="Google арқылы кіру" variant="secondary" size="lg" full onPress={() => router.push('/google')} />
        <Text variant="micro" tone="muted" align="center">
          Google кіру прототипте симуляцияланған — нақты аккаунтқа қосылмайды.
        </Text>
      </View>

      <GlassCard variant="glass" style={{ marginTop: spacing.xxxl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs }}>
          <Text variant="h3" style={{ flex: 1 }}>
            Демо аккаунттар
          </Text>
          <DemoBadge label="Прототип" />
        </View>
        <Text variant="caption" tone="secondary" style={{ marginBottom: spacing.sm }}>
          Рөлдерді жылдам тексеру үшін. Бұл нақты авторизация емес.
        </Text>
        {DEMO_ACCOUNTS.map((a, i) => (
          <View key={a.userId}>
            {i > 0 ? <Divider inset={48} /> : null}
            <ListRow
              testID={`demo-${a.role}`}
              icon={roleIcon[a.role]}
              title={a.title}
              subtitle={a.description}
              onPress={() => {
                switchRole(a.userId, a.role);
                router.replace(homeFor(a.role) as never);
              }}
            />
          </View>
        ))}
      </GlassCard>
      <Notice
        style={{ marginTop: spacing.lg }}
        tone="neutral"
        text="Барлық деректер ойдан шығарылған және құрылғыда жергілікті сақталады. Рөлдік шектеулер тек көрсету үшін, өндірістік қауіпсіздік емес."
      />
      <Text variant="micro" tone="muted" align="center" style={{ marginTop: spacing.xl }} color={colors.textMuted}>
        Жалғастыру арқылы сіз демо-нұсқаның шарттарымен келісесіз.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: spacing.huge, paddingBottom: spacing.xxxl },
});
