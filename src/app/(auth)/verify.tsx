import { router } from 'expo-router';
import { MessageSquareText } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { GlassButton, GlassView } from '@/components/glass';
import { DemoBadge, Notice } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { maskPhone } from '@/domain/phone';
import { createStudentAccount } from '@/services/accounts';
import { authService, homeFor } from '@/services/auth';
import { haptic } from '@/services/haptics';
import { useCommunity, useSession } from '@/store';
import { colors, fonts, ink, radius, spacing } from '@/theme/tokens';

const LEN = 4;

export default function Verify() {
  const phone = useSession((s) => s.pendingPhone);
  const code = useSession((s) => s.pendingCode);
  const resend = useSession((s) => s.resendCode);
  const signIn = useSession((s) => s.signIn);
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(60);
  const input = useRef<TextInputInstance>(null);

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const checking = useRef(false);

  const submit = async (entered: string) => {
    // The last digit submits by itself; pressing «Растау» at the same moment must not repeat it.
    if (checking.current) return;
    checking.current = true;
    setBusy(true);
    const ok = await authService.verifyCode(code, entered);
    setBusy(false);
    if (!ok) {
      checking.current = false;
      haptic.error();
      setError('Код қате. Қайта тексеріп көріңіз.');
      setValue('');
      return;
    }
    haptic.success();
    const existing = phone ? authService.findUserByPhone(useCommunity.getState().users, phone) : null;
    if (existing) {
      signIn(existing.id, existing.role, 'phone');
      router.replace(homeFor(existing.role) as never);
    } else {
      const id = createStudentAccount({ phone });
      signIn(id, 'student', 'phone', 'profile');
      router.replace('/profile-setup');
    }
  };

  const onChange = (t: string) => {
    const digits = t.replace(/\D/g, '').slice(0, LEN);
    setValue(digits);
    setError(null);
    if (digits.length === LEN) submit(digits);
  };

  return (
    <Screen title="Растау коды" subtitle={phone ? `${maskPhone(phone)} нөміріне код «жіберілді»` : 'Нөмір көрсетілмеген'}>
      <GlassView material="accent" radius={radius.lg} style={styles.demo}>
        <MessageSquareText size={20} color={colors.accentStrong} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Text variant="caption" color={colors.accentStrong} weight="700">
              Демо SMS
            </Text>
            <DemoBadge label="Симуляция" />
          </View>
          <Text variant="body" color={colors.accentStrong} style={{ marginTop: 2 }}>
            Сіздің кодыңыз: <Text variant="h3" color={colors.accentStrong} testID="demo-code">{code ?? '—'}</Text>
          </Text>
        </View>
      </GlassView>

      <Pressable onPress={() => input.current?.focus()} style={styles.boxes} accessibilityLabel="Растау кодын енгізу өрісі">
        {Array.from({ length: LEN }).map((_, i) => {
          const ch = value[i];
          const active = i === value.length;
          return (
            <View key={i} style={[styles.box, active && { borderColor: colors.accent }, error && { borderColor: colors.error }]}>
              <Text variant="title">{ch ?? ''}</Text>
            </View>
          );
        })}
        <TextInput
          ref={input}
          value={value}
          onChangeText={onChange}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={LEN}
          autoFocus
          style={[styles.hidden, { fontFamily: fonts.family }]}
          accessibilityLabel="Растау коды"
          testID="code-input"
        />
      </Pressable>
      {error ? (
        <Text variant="callout" tone="error" align="center" accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}

      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <GlassButton title="Растау" size="lg" full loading={busy} disabled={value.length < LEN} onPress={() => submit(value)} />
        <GlassButton
          title={left > 0 ? `Кодты қайта жіберу (${left} с)` : 'Кодты қайта жіберу'}
          variant="ghost"
          disabled={left > 0}
          style={{ alignSelf: 'center' }}
          onPress={async () => {
            const r = await authService.requestCode(phone ?? '');
            resend(r.code);
            setLeft(60);
            setValue('');
          }}
        />
      </View>
      <Notice style={{ marginTop: spacing.xl }} tone="neutral" text="Прототипте нақты SMS-шлюз қосылмаған. Өндірістік нұсқада код серверде тексеріледі." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  demo: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, marginBottom: spacing.xxl },
  boxes: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, marginBottom: spacing.lg },
  box: {
    width: 62,
    height: 70,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: ink(0.14),
    backgroundColor: ink(0.05),
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { position: 'absolute', opacity: 0.011, width: '100%', height: '100%', color: 'transparent' },
});
