import { router } from 'expo-router';
import { BrainCircuit, Map as MapIcon, Trophy } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassButton, GlassView } from '@/components/glass';
import { Illustration } from '@/components/illustrations/Illustration';
import { ModuleCover } from '@/components/illustrations/ModuleCover';
import { AmbientBackground } from '@/components/ui/AmbientBackground';
import { Text } from '@/components/ui/Text';
import { useSession } from '@/store';
import { colors, radius, spacing } from '@/theme/tokens';

const pages = [
  {
    icon: MapIcon,
    title: 'Қазақстан тарихы — бір қосымшада',
    text: '16 модуль, бейнесабақтар, толық теория, конспект пен презентация. Ежелгі дәуірден бүгінгі күнге дейін.',
    art: 'cover' as const,
  },
  {
    icon: Trophy,
    title: 'ҰБТ-ға жүйелі дайындық',
    text: 'Тақырыптық тесттер, модульдік емтихандар, ҰБТ сынақ тесті, қатемен жұмыс және флеш-карталар.',
    art: 'golden-man' as const,
  },
  {
    icon: BrainCircuit,
    title: 'Жеке талдау және ынталандыру',
    text: 'Әлсіз тақырыптарды анықтайтын талдау, оқу сериясы, рейтинг және сертификат. Мұғаліммен тікелей сабақтар.',
    art: 'yurt' as const,
  },
];

export default function Onboarding() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const ref = useRef<ScrollViewInstance>(null);
  const finish = useSession((s) => s.finishOnboarding);
  const pageW = width;

  const go = (i: number) => {
    ref.current?.scrollTo({ x: i * pageW, animated: true });
    setPage(i);
  };
  const done = () => {
    finish();
    router.replace('/welcome');
  };

  return (
    <View style={{ flex: 1 }}>
      <AmbientBackground intensity={1.3} />
      <View style={[styles.skip, { top: insets.top + spacing.sm }]}>
        <GlassButton title="Өткізу" variant="ghost" size="sm" onPress={done} />
      </View>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / pageW))}
        scrollEventThrottle={16}
      >
        {pages.map((p, i) => {
          const Icon = p.icon;
          return (
            <View key={p.title} style={{ width: pageW, paddingTop: insets.top + 70, paddingHorizontal: spacing.xxl, alignItems: 'center' }}>
              <View style={{ width: '100%', maxWidth: 460 }}>
                <GlassView material="panel" radius={radius.xl} style={{ height: Math.min(300, height * 0.36), overflow: 'hidden', marginBottom: spacing.xxxl }}>
                  {p.art === 'cover' ? (
                    <ModuleCover theme="khanate" style={StyleSheet.absoluteFill} />
                  ) : (
                    <Illustration name={p.art} caption={false} height={Math.min(300, height * 0.36)} style={{ flex: 1 }} />
                  )}
                </GlassView>
                {page === i ? (
                  <Animated.View entering={FadeInDown.duration(380)}>
                    <View style={styles.iconBubble}>
                      <Icon size={22} color={colors.lavender} />
                    </View>
                    <Text variant="title" style={{ marginTop: spacing.lg }}>
                      {p.title}
                    </Text>
                    <Text variant="body" tone="secondary" style={{ marginTop: spacing.md }}>
                      {p.text}
                    </Text>
                  </Animated.View>
                ) : (
                  <View style={{ height: 160 }} />
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.dots} accessibilityLabel={`${page + 1}-бет, барлығы ${pages.length}`}>
          {pages.map((_, i) => (
            <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
          ))}
        </View>
        <GlassButton
          title={page === pages.length - 1 ? 'Бастау' : 'Келесі'}
          onPress={() => (page === pages.length - 1 ? done() : go(page + 1))}
          size="lg"
          style={{ minWidth: 180 }}
          testID="onboarding-next"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skip: { position: 'absolute', right: spacing.lg, zIndex: 5 },
  iconBubble: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(121,85,233,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.35)',
  },
  footer: { paddingHorizontal: spacing.xxl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', maxWidth: 520, width: '100%', alignSelf: 'center' },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.2)' },
  dotActive: { width: 26, backgroundColor: colors.violetLiquid },
});
