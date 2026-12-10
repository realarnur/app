import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Info } from 'lucide-react-native';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { GlassButton } from '@/components/glass';
import { Notice } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { formatKzPhone, isValidKzMobile } from '@/domain/phone';
import { authService } from '@/services/auth';
import { useSession } from '@/store';
import { spacing } from '@/theme/tokens';

const schema = z.object({
  phone: z.string().refine(isValidKzMobile, 'Қазақстандық ұялы нөмірді толық енгізіңіз: +7 (7XX) XXX-XX-XX'),
});
type Form = z.infer<typeof schema>;

export default function PhoneLogin() {
  const startPhone = useSession((s) => s.startPhone);
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, formState, setValue } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { phone: '+7 ' }, mode: 'onSubmit' });

  const submit = handleSubmit(async ({ phone }) => {
    setBusy(true);
    const { code } = await authService.requestCode(phone);
    startPhone(formatKzPhone(phone), code);
    setBusy(false);
    router.push('/verify');
  });

  return (
    <Screen title="Телефон нөмірі" subtitle="Кіру үшін ұялы нөміріңізді енгізіңіз. Біз растау кодын көрсетеміз.">
      <Controller
        control={control}
        name="phone"
        render={({ field }) => (
          <TextField
            label="Ұялы телефон"
            value={field.value}
            onChangeText={(t) => field.onChange(formatKzPhone(t))}
            onBlur={field.onBlur}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            placeholder="+7 (7XX) XXX-XX-XX"
            maxLength={18}
            error={formState.errors.phone?.message}
            testID="phone-input"
            onSubmitEditing={() => submit()}
          />
        )}
      />
      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <GlassButton title="Код алу" size="lg" full loading={busy} onPress={submit} testID="phone-submit" />
        <GlassButton title="Демо оқушы нөмірін қою" variant="ghost" onPress={() => setValue('phone', formatKzPhone('+77011234567'))} style={{ alignSelf: 'center' }} />
      </View>
      <Notice
        icon={Info}
        style={{ marginTop: spacing.xl }}
        text="Прототип: SMS шын мәнінде жіберілмейді. Растау коды келесі экранда «Демо код» ретінде көрсетіледі. Жаңа нөмір енгізсеңіз — жаңа оқушы профилі жасалады."
      />
      <Text variant="micro" tone="muted" style={{ marginTop: spacing.lg }}>
        Қолдау көрсетілетін операторлар: 700–708, 747, 771, 775–778.
      </Text>
    </Screen>
  );
}
