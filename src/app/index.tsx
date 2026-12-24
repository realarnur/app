/** Animated launch screen, then routes the user by onboarding / auth state and role. */
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { LogoMark, Wordmark } from '@/components/illustrations/Logo';
import { AmbientBackground } from '@/components/ui/AmbientBackground';
import { Text } from '@/components/ui/Text';
import { nextRouteForSession } from '@/store/navigation';
import { useReduceMotion } from '@/theme/a11y';

export default function Splash() {
  const reduceMotion = useReduceMotion();
  const spin = useSharedValue(0);
  const scale = useSharedValue(reduceMotion ? 1 : 0.86);

  useEffect(() => {
    if (!reduceMotion) {
      spin.value = withRepeat(withTiming(360, { duration: 2400, easing: Easing.linear }), -1);
      scale.value = withDelay(80, withTiming(1, { duration: 700, easing: Easing.out(Easing.back(1.6)) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only while this screen is on top: a tapped notification may have opened its page over it.
  useFocusEffect(
    useCallback(() => {
      const t = setTimeout(() => router.replace(nextRouteForSession() as never), reduceMotion ? 350 : 1500);
      return () => clearTimeout(t);
    }, [reduceMotion]),
  );

  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }, { scale: scale.value }] }));

  return (
    <View style={styles.root}>
      <AmbientBackground />
      <Animated.View style={ring}>
        <LogoMark size={120} />
      </Animated.View>
      <Animated.View entering={reduceMotion ? undefined : FadeIn.delay(250).duration(500)} style={{ alignItems: 'center', marginTop: 24 }}>
        <Wordmark />
        <Text variant="callout" tone="secondary" style={{ marginTop: 8 }}>
          Біліміңді жаңа деңгейге көтер
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
