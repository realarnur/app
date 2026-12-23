import { router } from 'expo-router';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton } from '@/components/glass';
import { Chip, ListRow, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { uid } from '@/domain/random';
import { deleteSlideFiles } from '@/services/slides';
import { useContent } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { CoverTheme, Module } from '@/types/models';

export default function AdminCourse() {
  const wide = useAdminWide();
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const course = useContent((s) => s.course);
  const [open, setOpen] = useState<string | null>(null);
  const [edit, setEdit] = useState<Module | null>(null);
  const [form, setForm] = useState({ title: '', period: '', description: '', published: true });
  const sorted = [...modules].sort((a, b) => a.order - b.order);

  const openEdit = (m: Module | null) => {
    const base: Module = m ?? {
      id: '',
      order: (sorted[sorted.length - 1]?.order ?? 0) + 1,
      title: '',
      period: '',
      description: '',
      cover: 'independence' as CoverTheme,
      lessonIds: [],
      examTestId: '',
      published: false,
    };
    setEdit(base);
    setForm({ title: base.title, period: base.period, description: base.description, published: base.published });
  };
  const save = () => {
    if (!edit || form.title.trim().length < 3) return;
    const id = edit.id || uid('m');
    useContent.getState().upsertModule({ ...edit, id, examTestId: edit.examTestId || `t-${id}`, title: form.title.trim(), period: form.period.trim(), description: form.description.trim(), published: form.published });
    toast(edit.id ? 'Модуль сақталды' : 'Модуль қосылды', 'success');
    setEdit(null);
  };
  const move = (m: Module, dir: -1 | 1) => {
    const idx = sorted.findIndex((x) => x.id === m.id);
    const other = sorted[idx + dir];
    if (!other) return;
    const st = useContent.getState();
    st.upsertModule({ ...m, order: other.order });
    st.upsertModule({ ...other, order: m.order });
  };
  const removeModule = async (m: Module) => {
    if (!(await confirm({ title: 'Модульді жою', message: `«${m.title}» және оның ${m.lessonIds.length} сабағы жойылады.`, confirmLabel: 'Жою', destructive: true }))) return;
    const removed = m.lessonIds.map((id) => lessons[id]);
    useContent.getState().deleteModule(m.id);
    void deleteSlideFiles(removed);
    toast('Модуль жойылды', 'info');
  };

  return (
    <Screen title="Курс және сабақтар" subtitle={`${course.title} · ${modules.length} модуль · ${Object.keys(lessons).length} сабақ`} back={!wide} width="wide" headerRight={<GlassButton title="Модуль" icon={Plus} size="sm" onPress={() => openEdit(null)} />}>
      <View style={{ gap: spacing.sm }}>
        {sorted.map((m, i) => {
          const expanded = open === m.id;
          return (
            <View key={m.id}>
              <GlassCard padding={spacing.md}>
                <Row>
                  <Text variant="h3" tone="accentStrong" style={{ width: 34 }}>
                    {m.order}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text variant="callout" weight="700">
                      {m.title}
                    </Text>
                    <Text variant="caption" tone="secondary">
                      {m.period} · {m.lessonIds.length} сабақ
                    </Text>
                    {!wide ? <PublishedChip published={m.published} style={{ alignSelf: 'flex-start', marginTop: 6 }} /> : null}
                  </View>
                  {wide ? <PublishedChip published={m.published} /> : null}
                  {wide ? (
                    <>
                      <GlassIconButton icon={ArrowUp} label="Жоғары" size={32} disabled={i === 0} onPress={() => move(m, -1)} />
                      <GlassIconButton icon={ArrowDown} label="Төмен" size={32} disabled={i === sorted.length - 1} onPress={() => move(m, 1)} />
                    </>
                  ) : null}
                  <GlassIconButton icon={Pencil} label="Өңдеу" size={32} onPress={() => openEdit(m)} />
                  <GlassIconButton icon={expanded ? ChevronUp : ChevronDown} label={expanded ? 'Жабу' : 'Сабақтар'} size={32} onPress={() => setOpen(expanded ? null : m.id)} />
                </Row>
              </GlassCard>
              {expanded ? (
                <GlassCard variant="solid" padding={spacing.sm} style={{ marginTop: 4, marginLeft: spacing.lg }}>
                  {m.lessonIds.map((lid) => {
                    const l = lessons[lid];
                    if (!l) return null;
                    return (
                      <ListRow
                        key={lid}
                        title={`${l.order}. ${l.title}`}
                        subtitle={`${l.full ? 'Толық әзірленген' : 'Қысқа'} · ${l.durationMin} мин · ${l.published ? 'жарияланған' : 'жасырын'}`}
                        chevron
                        onPress={() => router.push(`/admin/lesson/${lid}`)}
                      />
                    );
                  })}
                  <Row style={{ padding: spacing.sm }}>
                    <GlassButton title="Сабақ қосу" icon={Plus} size="sm" variant="secondary" onPress={() => router.push(`/admin/lesson/new?module=${m.id}`)} />
                    <GlassButton title="Модульді жою" icon={Trash2} size="sm" variant="ghost" onPress={() => removeModule(m)} />
                  </Row>
                </GlassCard>
              ) : null}
            </View>
          );
        })}
      </View>
      <GlassBottomSheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Модульді өңдеу' : 'Жаңа модуль'}>
        <View style={{ gap: spacing.md }}>
          <TextField label="Атауы" value={form.title} onChangeText={(t) => setForm((f) => ({ ...f, title: t }))} error={form.title.length > 0 && form.title.trim().length < 3 ? 'Кемінде 3 таңба' : undefined} />
          <TextField label="Кезеңі" value={form.period} onChangeText={(t) => setForm((f) => ({ ...f, period: t }))} placeholder="Мысалы, 1991 жылдан бастап" />
          <TextField label="Сипаттама" multiline value={form.description} onChangeText={(t) => setForm((f) => ({ ...f, description: t }))} />
          <ToggleRow title="Жарияланған" value={form.published} onChange={(v) => setForm((f) => ({ ...f, published: v }))} />
          <GlassButton title="Сақтау" full disabled={form.title.trim().length < 3} onPress={save} />
          <Text variant="caption" color={colors.textMuted}>
            Модуль мұқабасы стильдендірілген абстрактілі өрнекпен көрсетіледі.
          </Text>
        </View>
      </GlassBottomSheet>
    </Screen>
  );
}

function PublishedChip({ published, style }: { published: boolean; style?: object }) {
  return <Chip label={published ? 'Жарияланған' : 'Жасырын'} icon={published ? Eye : EyeOff} tone={published ? 'success' : 'muted'} size="sm" style={style} />;
}
