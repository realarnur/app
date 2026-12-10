import { router } from 'expo-router';
import {
  Accessibility,
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Contrast,
  Flame,
  Info,
  Layers,
  LogOut,
  Megaphone,
  MessageCircle,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
  Video,
  Wand2,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { GlassButton, GlassCard, GlassSegmentedControl } from '@/components/glass';
import { Chip, Divider, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { fromAlmaty, toAlmaty } from '@/domain/time';
import { cancelReminder, localNotificationsSupported, scheduleReminder } from '@/services/notifications';
import { signOutFlow } from '@/services/session';
import { nowMs, resetDemoData, useCurrentUser, useLearning, useSettings } from '@/store';
import type { A11yOverride, NotificationPrefs } from '@/store/types';
import { confirm, toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';

const PREFS: { key: keyof Omit<NotificationPrefs, 'reminderMinutes'>; title: string; icon: typeof Bell }[] = [
  { key: 'live', title: 'Тікелей сабақтар', icon: Video },
  { key: 'lessons', title: 'Жаңа сабақтар', icon: BookOpen },
  { key: 'homework', title: 'Үй жұмыстары', icon: ClipboardList },
  { key: 'results', title: 'Тест нәтижелері', icon: Award },
  { key: 'messages', title: 'Хабарламалар', icon: MessageCircle },
  { key: 'streak', title: 'Оқу сериясы', icon: Flame },
  { key: 'announcements', title: 'Хабарландырулар', icon: Megaphone },
];
const DAILY_KEY = 'daily-study';

export default function SettingsScreen() {
  const user = useCurrentUser();
  const s = useSettings();
  const [studyHour, setStudyHour] = useState(19);
  const dailyOn = DAILY_KEY in s.scheduledReminderIds;

  const toggleDaily = async (on: boolean) => {
    if (!on) {
      await cancelReminder(s.scheduledReminderIds[DAILY_KEY]);
      s.setReminderId(DAILY_KEY, null);
      return;
    }
    const p = toAlmaty(nowMs());
    let at = fromAlmaty(p.year, p.month, p.day, studyHour, 0).getTime();
    if (at <= nowMs()) at += 86_400_000;
    const id = await scheduleReminder({ title: 'Оқу уақыты келді 📚', body: 'Бүгінгі сабақты жалғастырып, серияңызды сақтаңыз.', at: new Date(at - (nowMs() - Date.now())), route: '/home' });
    s.setReminderId(DAILY_KEY, id ?? 'in-app');
    toast(id ? `Еске салғыш ${studyHour}:00-ге орнатылды` : 'Жүйелік хабарландыру қолжетімсіз — қолданба ішіндегі еске салғыш қолданылады', 'success');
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
              <Timer size={20} color="#C4B5FD" />
              <Text variant="callout" weight="600" style={{ flex: 1 }}>
                Күнделікті мақсат
              </Text>
              <Text variant="callout" weight="700">
                {s.dailyGoalMin} мин
              </Text>
            </Row>
            <Row wrap style={{ marginTop: spacing.md }}>
              {[10, 20, 30, 45, 60].map((m) => (
                <Chip key={m} label={`${m} мин`} selected={s.dailyGoalMin === m} tone={s.dailyGoalMin === m ? 'violet' : 'neutral'} onPress={() => s.setDailyGoal(m)} />
              ))}
            </Row>
            <Divider />
            <ToggleRow title="Күнделікті оқу еске салғышы" subtitle={`Күн сайын ${studyHour}:00 (Алматы)`} icon={CalendarClock} value={dailyOn} onChange={toggleDaily} />
            {!dailyOn ? (
              <Row wrap style={{ marginTop: spacing.xs }}>
                {[8, 13, 17, 19, 21].map((h) => (
                  <Chip key={h} size="sm" label={`${h}:00`} selected={studyHour === h} tone={studyHour === h ? 'violet' : 'neutral'} onPress={() => setStudyHour(h)} />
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
            <Chip key={m} label={`${m} мин`} selected={s.notificationPrefs.reminderMinutes === m} tone={s.notificationPrefs.reminderMinutes === m ? 'violet' : 'neutral'} onPress={() => s.setNotificationPrefs({ reminderMinutes: m })} />
          ))}
        </Row>
      </GlassCard>
      <Notice
        style={{ marginTop: spacing.md }}
        tone="muted"
        text={
          localNotificationsSupported
            ? 'Жергілікті хабарландырулар құрылғыда жоспарланады. Push-сервер прототипте қосылмаған.'
            : 'Вебте жүйелік хабарландырулар жоспарланбайды — барлығы қолданба ішіндегі хабарландыру орталығында көрсетіледі.'
        }
      />

      <SectionHeader title="Қолжетімділік" />
      <GlassCard>
        <Row gap={spacing.md} style={{ marginBottom: spacing.sm }}>
          <Accessibility size={20} color="#C4B5FD" />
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
          <Contrast size={20} color="#C4B5FD" />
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
              title="Флеш-карта прогресін тазалау"
              icon={Layers}
              onPress={async () => {
                if (await confirm({ title: 'Флеш-карталар', message: 'Барлық карта бастапқы қорапқа оралады.', confirmLabel: 'Тазалау', destructive: true })) {
                  useLearning.getState().resetCards(user.id);
                  toast('Флеш-карта прогресі тазаланды', 'info');
                }
              }}
            />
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
              resetDemoData();
              toast('Демо деректері қалпына келтірілді', 'success');
            }
          }}
          testID="settings-reset"
        />
      </GlassCard>

      <SectionHeader title="Қолданба туралы" />
      <GlassCard padding={spacing.sm}>
        <ListRow title="Демо басқару панелі" subtitle="Рөл ауыстыру, уақыт симуляциясы" icon={Wand2} chevron onPress={() => router.push('/demo')} />
        {user?.role === 'student' ? <ListRow title="ЖИ көмекші (симуляция)" icon={Sparkles} chevron onPress={() => router.push('/ai')} /> : null}
        <ListRow title="TARIH 360 · прототип 1.0" subtitle={`Платформа: ${Platform.OS} · барлық деректер құрылғыда сақталады`} icon={Info} />
      </GlassCard>
      <GlassButton title="Шығу" icon={LogOut} variant="danger" full style={{ marginTop: spacing.xl }} onPress={signOutFlow} />
    </Screen>
  );
}
