import { ListChecks, Pencil, ShieldAlert, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton, GlassSegmentedControl } from '@/components/glass';
import { Chip, EmptyState, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { testKindLabel } from '@/services/testing';
import { useContent, useSettings, useUserMap } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { Test, TestKind } from '@/types/models';

type Tab = 'topic' | 'module' | 'lesson';

export default function AdminTests() {
  const wide = useAdminWide();
  const tests = useContent((s) => s.tests);
  const unt = useSettings((s) => s.untConfig);
  const setUnt = useSettings((s) => s.setUntConfig);
  const users = useUserMap();
  const [tab, setTab] = useState<Tab>('topic');
  const [edit, setEdit] = useState<Test | null>(null);
  const list = useMemo(() => Object.values(tests).filter((t) => t.kind === (tab as TestKind)).sort((a, b) => a.title.localeCompare(b.title, 'kk')), [tests, tab]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    Object.values(tests).forEach((t) => (c[t.kind] = (c[t.kind] ?? 0) + 1));
    return c;
  }, [tests]);
  const patch = (t: Test, p: Partial<Test>) => {
    const next = { ...t, ...p };
    useContent.getState().upsertTest(next);
    setEdit(next);
  };
  const remove = async (t: Test) => {
    if (!(await confirm({ title: 'Тестті жою', message: `«${t.title}» жойылады.`, confirmLabel: 'Жою', destructive: true }))) return;
    useContent.getState().deleteTest(t.id);
    toast('Тест жойылды', 'info');
  };

  return (
    <Screen title="Тесттер" subtitle={`${Object.keys(tests).length} тест`} back={!wide} width="wide">
      <SectionHeader title="ҰБТ сынақ тестінің баптаулары" style={{ marginTop: 0 }} />
      <GlassCard>
        <Notice icon={ShieldAlert} tone="warning" text="Бұл — оқу мақсатындағы демо-симулятор. Ол ресми ҰБТ форматы немесе Ұлттық тестілеу орталығының материалы емес." />
        <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.lg }}>
          Сұрақ саны
        </Text>
        <Row wrap style={{ marginTop: spacing.xs }}>
          {[10, 15, 20, 30].map((n) => (
            <Chip key={n} size="sm" label={`${n}`} selected={unt.questionCount === n} tone={unt.questionCount === n ? 'accent' : 'neutral'} onPress={() => setUnt({ questionCount: n })} />
          ))}
        </Row>
        <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.md }}>
          Уақыт
        </Text>
        <Row wrap style={{ marginTop: spacing.xs }}>
          {[20, 30, 40, 60].map((n) => (
            <Chip key={n} size="sm" label={`${n} мин`} selected={unt.timeLimitMin === n} tone={unt.timeLimitMin === n ? 'accent' : 'neutral'} onPress={() => setUnt({ timeLimitMin: n })} />
          ))}
        </Row>
        <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.md }}>
          Өту шегі
        </Text>
        <Row wrap style={{ marginTop: spacing.xs }}>
          {[50, 60, 70, 80].map((n) => (
            <Chip key={n} size="sm" label={`${n}%`} selected={unt.passingScore === n} tone={unt.passingScore === n ? 'accent' : 'neutral'} onPress={() => setUnt({ passingScore: n })} />
          ))}
        </Row>
      </GlassCard>

      <SectionHeader title="Тесттер тізімі" />
      <GlassSegmentedControl<Tab>
        segments={[
          { key: 'topic', label: `Мұғалім тесттері · ${counts.topic ?? 0}` },
          { key: 'module', label: `Модульдік · ${counts.module ?? 0}` },
          { key: 'lesson', label: `Сабақ тесттері · ${counts.lesson ?? 0}` },
        ]}
        value={tab}
        onChange={setTab}
        scrollable
        style={{ marginBottom: spacing.md }}
      />
      <View style={{ gap: spacing.xs }}>
        {!list.length ? <EmptyState icon={ListChecks} title="Бұл санатта тест жоқ" message={tab === 'topic' ? 'Мұғалімдер тест құрастырушыда жасаған тесттер осында пайда болады.' : 'Сабақтар мен модульдер қосылғанда олардың тесттері осында шығады.'} /> : null}
        {list.map((t) => (
          <GlassCard key={t.id} padding={spacing.md}>
            <Row style={{ alignItems: 'flex-start' }}>
              <ListChecks size={18} color={colors.accentStrong} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text variant="callout" weight="600">
                  {t.title}
                </Text>
                <Row wrap style={{ marginTop: spacing.xs }}>
                  <Chip size="sm" label={`${t.questionIds.length} сұрақ`} tone={t.questionIds.length ? 'neutral' : 'error'} />
                  <Chip size="sm" label={t.timeLimitSec ? `${Math.round(t.timeLimitSec / 60)} мин` : 'Уақытсыз'} />
                  {t.kind !== 'lesson' ? <Chip size="sm" label={`${t.passingScore}%`} /> : null}
                  <Chip size="sm" label={t.published ? 'Жарияланған' : 'Жоба'} tone={t.published ? 'success' : 'muted'} />
                  {t.createdBy ? <Chip size="sm" label={users.get(t.createdBy)?.fullName ?? ''} tone="accent" /> : null}
                </Row>
              </View>
              <GlassIconButton icon={Pencil} label="Баптау" size={32} onPress={() => setEdit(t)} />
              {t.kind === 'topic' ? <GlassIconButton icon={Trash2} label="Жою" size={32} onPress={() => remove(t)} /> : null}
            </Row>
          </GlassCard>
        ))}
      </View>

      <GlassBottomSheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.title} subtitle={edit ? testKindLabel[edit.kind] : ''}>
        {edit ? (
          <View>
            <ToggleRow title="Жарияланған" value={edit.published} onChange={(v) => patch(edit, { published: v })} />
            <ToggleRow title="Сұрақтарды араластыру" value={edit.shuffleQuestions} onChange={(v) => patch(edit, { shuffleQuestions: v })} />
            <ToggleRow title="Нұсқаларды араластыру" value={edit.shuffleOptions} onChange={(v) => patch(edit, { shuffleOptions: v })} />
            <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.md }}>
              Уақыт шегі
            </Text>
            <Row wrap style={{ marginTop: spacing.xs }}>
              {[0, 5, 10, 15, 20, 30].map((n) => (
                <Chip key={n} size="sm" label={n ? `${n} мин` : 'Шексіз'} selected={Math.round(edit.timeLimitSec / 60) === n} tone={Math.round(edit.timeLimitSec / 60) === n ? 'accent' : 'neutral'} onPress={() => patch(edit, { timeLimitSec: n * 60 })} />
              ))}
            </Row>
            {edit.kind !== 'lesson' ? (
              <>
                <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.md }}>
                  Өту шегі
                </Text>
                <Row wrap style={{ marginTop: spacing.xs }}>
                  {[50, 60, 70, 80, 90].map((n) => (
                    <Chip key={n} size="sm" label={`${n}%`} selected={edit.passingScore === n} tone={edit.passingScore === n ? 'accent' : 'neutral'} onPress={() => patch(edit, { passingScore: n })} />
                  ))}
                </Row>
              </>
            ) : (
              <Notice style={{ marginTop: spacing.md }} tone="muted" text="Сабақ тестінің өту шегі сабақтың өзінде (мұғалім/әкімші) немесе платформа баптауларында анықталады." />
            )}
            <GlassButton title="Дайын" full style={{ marginTop: spacing.xl }} onPress={() => { setEdit(null); toast('Сақталды', 'success'); }} />
          </View>
        ) : null}
      </GlassBottomSheet>
    </Screen>
  );
}
