import { router } from 'expo-router';
import { BookMarked, GalleryVerticalEnd, Map as MapIcon } from 'lucide-react-native';
import React from 'react';
import { GlassSearchBar } from '@/components/glass';
import { IconTile } from '@/components/ui/IconTile';
import { RowGroup } from '@/components/ui/RowGroup';
import { Screen } from '@/components/ui/Screen';
import { spacing } from '@/theme/tokens';

const ITEMS = [
  { key: 'atlas', title: 'Атлас', subtitle: 'Тарихи карталар', icon: MapIcon, route: '/atlas', tone: 'accent' },
  { key: 'timeline', title: 'Хронология', subtitle: 'Оқиғалар мен күндер', icon: GalleryVerticalEnd, route: '/timeline', tone: 'sun' },
  { key: 'encyclopedia', title: 'Анықтама', subtitle: 'Тұлғалар, мемлекеттер, терминдер', icon: BookMarked, route: '/encyclopedia', tone: 'coral' },
] as const;

const openSearch = () => router.push('/search');

/** Materials tab: what a student looks things up in, plus one search over all of it and the lessons. */
export default function Materials() {
  return (
    <Screen title="Материал" back={false} tabBarSpace>
      <GlassSearchBar value="" onChangeText={() => undefined} onPressFake={openSearch} style={{ marginBottom: spacing.lg }} />
      <RowGroup
        rows={ITEMS.map((it) => ({
          key: it.key,
          left: <IconTile icon={it.icon} tone={it.tone} />,
          title: it.title,
          subtitle: it.subtitle,
          onPress: () => router.push(it.route),
          testID: `material-${it.key}`,
        }))}
      />
    </Screen>
  );
}
