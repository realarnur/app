import { router } from 'expo-router';
import {
  Accessibility,
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Contrast,
  Download,
  Flame,
  Info,
  LogOut,
  Megaphone,
  MessageCircle,
  RotateCcw,
  Search,
  Timer,
  Video,
  Wand2,
} from 'lucide-react-native';
import React from 'react';
import { Platform, View } from 'react-native';
import { GlassButton, GlassCard, GlassSegmentedControl } from '@/components/glass';
import { Chip, Divider, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { DAILY_KEY, IN_APP } from '@/domain/reminders';
import { dayKey, fromAlmaty, toAlmaty } from '@/domain/time';
import { cancelReminder, localNotificationsSupported, scheduleDailyReminder } from '@/services/notifications';
import { resetDemoFlow } from '@/services/reset';
import { signOutFlow } from '@/services/session';
import { nowMs, useCurrentUser, useLearning, useSettings } from '@/store';
import type { A11yOverride, NotificationPrefs } from '@/store/types';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';

const PREFS: { key: keyof Omit<NotificationPrefs, 'reminderMinutes'>; title: string; icon: typeof Bell }[] = [
  { key: 'live', title: 'Тікелей сабақтар', icon: Video },
  { key: 'lessons', title: 'Жаңа сабақтар', icon: BookOpen },
  { key: 'homework', title: 'Үй жұмыстары', icon: ClipboardList },
  { key: 'results', title: 'Тест нәтижелері', icon: Award },
  { key: 'messages', title: 'Хабарламалар', icon: MessageCircle },
  { key: 'streak', title: 'Оқу сериясы', icon: Flame },
  { key: 'announcements', title: 'Хабарландырулар', icon: Megaphone },
];

export default function SettingsScreen() {
  const user = useCurrentUser();
  const s = useSettings();
  const { studyHour, setStudyHour } = s;
  const dailyOn = DAILY_KEY in s.scheduledReminderIds;

  const toggleDaily = async (on: boolean) => {
    if (!on) {
      await cancelReminder(s.scheduledReminderIds[DAILY_KEY]);
      s.setReminderId(DAILY_KEY, null);
      return;
    }
    const p = toAlmaty(Date.now());
    const at = fromAlmaty(p.year, p.month, p.day, studyHour, 0);
    const id = await scheduleDailyReminder({ title: 'Оқу уақыты келді', body: 'Бүгінгі сабақты жалғастырып, серияңызды сақтаңыз.', at, route: '/home' });
    // Switched on after today's hour: the first in-app reminder comes tomorrow.
    s.setDailyReminderShownOn(toAlmaty(nowMs()).hour >= studyHour ? dayKey(nowMs()) : null);
    s.setReminderId(DAILY_KEY, id ?? IN_APP);
    toast(id ? `Еске салғыш күн сайын ${studyHour}:00-ге орнатылды` : 'Жүйелік хабарландыру қолжетімсіз: еске салғыш қолданба ашық кезде көрсетіледі', 'success');
  };

  const a11ySeg = (value: A11yOverride, onChange: (v: A11yOverride) => void) => (
    <GlassSegmentedControl<A11yOverride>
      size="sm"
      segments={[
        { key: 'system', label: 'Жүйе' },
        { key: 'on', label: 'Қосу' },
        { key: 'off', label: 'Өшіру' },
      ]}
      value={value}
      onChange={onChange}
    />
  );

  return (
    <Screen title="Баптаулар">
      {user?.role === 'student' ? (
        <>
          <SectionHeader title="Оқу" />
          <GlassCard>
            <Row gap={spacing.md}>
              <Timer size={20} color={colors.accentStrong} />
              <Text variant="callout" weight="600" style={{ flex: 1 }}>
                Күнделікті мақсат
              </Text>
              <Text variant="callout" weight="700">
                {s.dailyGoalMin} мин
              </Text>
            </Row>
            <Row wrap style={{ marginVertical: spacing.md }}>
              {[10, 20, 30, 45, 60].map((m) => (
                <Chip key={m} label={`${m} мин`} selected={s.dailyGoalMin === m} tone={s.dailyGoalMin === m ? 'accent' : 'neutral'} onPress={() => s.setDailyGoal(m)} />
              ))}
            </Row>
            <Divider />
            <ToggleRow title="Күнделікті оқу еске салғышы" subtitle={`Күн сайын ${studyHour}:00 (Алматы)`} icon={CalendarClock} value={dailyOn} onChange={toggleDaily} />
            {!dailyOn ? (
              <Row wrap style={{ marginTop: spacing.xs }}>
                {[8, 13, 17, 19, 21].map((h) => (
                  <Chip key={h} size="sm" label={`${h}:00`} selected={studyHour === h} tone={studyHour === h ? 'accent' : 'neutral'} onPress={() => setStudyHour(h)} />
                ))}
              </Row>
            ) : null}
          </GlassCard>
        </>
      ) : null}

      <SectionHeader title="Хабарландырулар" />
      <GlassCard>
        {PREFS.map((p) => (
          <ToggleRow key={p.key} title={p.title} icon={p.icon} value={s.notificationPrefs[p.key]} onChange={(v) => s.setNotificationPrefs({ [p.key]: v })} />
        ))}
        <Divider />
        <Text variant="callout" weight="600" style={{ marginTop: spacing.md }}>
          Тікелей сабақ алдында еске салу
        </Text>
        <Row wrap style={{ marginTop: spacing.sm }}>
          {[5, 10, 15, 30, 60].map((m) => (
            <Chip key={m} label={`${m} мин`} selected={s.notificationPrefs.reminderMinutes === m} tone={s.notificationPrefs.reminderMinutes === m ? 'accent' : 'neutral'} onPress={() => s.setNotificationPrefs({ reminderMinutes: m })} />
          ))}
        </Row>
      </GlassCard>
      <Notice
        style={{ marginTop: spacing.md }}
        tone="muted"
        text={
          localNotificationsSupported
            ? 'Жергілікті хабарландырулар құрылғыда жоспарланады. Push-сервер прототипте қосылмаған.'
            : 'Вебте жүйелік хабарландырулар жоспарланбайды: еске салғыштар қолданба ашық кезде көрсетіледі.'
        }
      />

      <SectionHeader title="Қолжетімділік" />
      <GlassCard>
        <Row gap={spacing.md} style={{ marginBottom: spacing.sm }}>
          <Accessibility size={20} color={colors.accentStrong} />
          <View style={{ flex: 1 }}>
            <Text variant="callout" weight="600">
              Қозғалысты азайту
            </Text>
            <Text variant="caption" tone="secondary">
              Анимацияларды жеңілдетеді
            </Text>
          </View>
        </Row>
        {a11ySeg(s.reduceMotion, s.setReduceMotion)}
        <Row gap={spacing.md} style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
          <Contrast size={20} color={colors.accentStrong} />
          <View style={{ flex: 1 }}>
            <Text variant="callout" weight="600">
              Мөлдірлікті азайту
            </Text>
            <Text variant="caption" tone="secondary">
              Шыны әсерін тұтас, контрасты беттермен ауыстырады
            </Text>
          </View>
        </Row>
        {a11ySeg(s.reduceTransparency, s.setReduceTransparency)}
      </GlassCard>

      <SectionHeader title="Деректер" />
      <GlassCard padding={spacing.sm}>
        {user?.role === 'student' ? (
          <>
            <ListRow
              title="Жүктелген материалдар"
              icon={Download}
              onPress={() => router.push('/downloads')}
              testID="settings-downloads"
            />
            <ListRow title="Сертификат" icon={Award} onPress={() => router.push('/certificate')} testID="settings-certificate" />
            <ListRow
              title="Іздеу тарихын тазалау"
              icon={Search}
              onPress={() => {
                useLearning.getState().clearRecentSearches(user.id);
                toast('Іздеу тарихы тазаланды', 'info');
              }}
            />
          </>
        ) : null}
        <ListRow
          title="Демо деректерін қалпына келтіру"
          subtitle="Барлық өзгерістер өшіп, бастапқы демо күйі қайтады"
          icon={RotateCcw}
          destructive
          onPress={async () => {
            if (await confirm({ title: 'Демо деректерін қалпына келтіру', message: 'Барлық прогресс, тест тарихы және өзгерістер жойылады. Жалғастырасыз ба?', confirmLabel: 'Қалпына келтіру', destructive: true })) {
              await resetDemoFlow();
            }
          }}
          testID="settings-reset"
        />
      </GlassCard>

      <SectionHeader title="Қолданба туралы" />
      <GlassCard padding={spacing.sm}>
        <ListRow title="Демо басқару панелі" subtitle="Рөл ауыстыру, уақыт симуляциясы" icon={Wand2} chevron onPress={() => router.push('/demo')} />
        <ListRow title="TARIH 360 · прототип 1.0" subtitle={`Платформа: ${Platform.OS} · барлық деректер құрылғыда сақталады`} icon={Info} />
      </GlassCard>
      <GlassButton title="Шығу" icon={LogOut} variant="secondary" full style={{ marginTop: spacing.xl }} onPress={signOutFlow} />
    </Screen>
  );
}
