/** Global hosts for promise-based dialogs and toasts (see store/ui.ts). */
import { CircleAlert, CircleCheck, Info } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUI } from '@/store/ui';
import { colors, radius, spacing } from '@/theme/tokens';
import { GlassButton } from '../glass/GlassButton';
import { GlassModal } from '../glass/GlassModal';
import { GlassView } from '../glass/GlassView';
import { Text } from './Text';

export function DialogHost() {
  const dialog = useUI((s) => s.dialog);
  const close = useUI((s) => s.closeDialog);
  return (
    <GlassModal visible={!!dialog} onClose={() => close(false)}>
      {dialog ? (
        <View accessibilityRole="alert">
          <Text variant="h3">{dialog.title}</Text>
          {dialog.message ? (
            <Text variant="callout" tone="secondary" style={{ marginTop: spacing.sm }}>
              {dialog.message}
            </Text>
          ) : null}
          <View style={styles.actions}>
            {!dialog.alertOnly ? <GlassButton title={dialog.cancelLabel ?? 'Бас тарту'} variant="secondary" onPress={() => close(false)} style={{ flex: 1 }} full /> : null}
            <GlassButton
              title={dialog.confirmLabel ?? 'Растау'}
              variant={dialog.destructive ? 'danger' : 'primary'}
              onPress={() => close(true)}
              style={{ flex: 1 }}
              full
              testID="dialog-confirm"
            />
          </View>
        </View>
      ) : null}
    </GlassModal>
  );
}

export function ToastHost() {
  const toasts = useUI((s) => s.toasts);
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.toastHost, { top: insets.top + 8 }]}>
      {toasts.map((t) => {
        const Icon = t.tone === 'success' ? CircleCheck : t.tone === 'error' ? CircleAlert : Info;
        const c = t.tone === 'success' ? colors.success : t.tone === 'error' ? colors.error : colors.accentStrong;
        return (
          <Animated.View key={t.id} entering={FadeInUp.springify().damping(18)} exiting={FadeOutUp.duration(160)} style={{ marginBottom: 8 }}>
            <GlassView material="panel" radius={radius.pill} style={styles.toast} accessibilityLiveRegion="polite" accessibilityRole="alert">
              <Icon size={18} color={c} />
              <Text variant="callout" weight="600" style={{ flexShrink: 1 }}>
                {t.text}
              </Text>
            </GlassView>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xxl },
  toastHost: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 100 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 12, paddingHorizontal: spacing.xl, maxWidth: 520 },
});
