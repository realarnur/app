import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarClock, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ScrollView, View } from 'react-native';
import { z } from 'zod';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton, GlassSearchBar, GlassSegmentedControl } from '@/components/glass';
import { personKindLabel } from '@/components/illustrations/Portrait';
import { markerKindLabel, SchematicMap } from '@/components/map/SchematicMap';
import { Chip, EmptyState, ListRow, Notice, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { MAP_VIEW } from '@/data/maps';
import { PERIODS } from '@/data/periods';
import { uid } from '@/domain/random';
import { normalize } from '@/domain/search';
import { useContent } from '@/store';
import { confirm, toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';
import type { HistoricalEvent, HistoricalPerson, MapMarker, PersonKind, PeriodId } from '@/types/models';

type Tab = 'persons' | 'events' | 'markers';

export default function AdminContent() {
  const wide = useAdminWide();
  const persons = useContent((s) => s.persons);
  const events = useContent((s) => s.events);
  const maps = useContent((s) => s.maps);
  const [tab, setTab] = useState<Tab>('persons');
  const [q, setQ] = useState('');
  const [mapId, setMapId] = useState(maps[0]?.id ?? '');
  const [editPerson, setEditPerson] = useState<HistoricalPerson | 'new' | null>(null);
  const [editEvent, setEditEvent] = useState<HistoricalEvent | 'new' | null>(null);
  const [editMarker, setEditMarker] = useState<MapMarker | 'new' | null>(null);
  const nq = normalize(q);
  const map = maps.find((m) => m.id === mapId);
  const personList = useMemo(() => persons.filter((p) => !nq || normalize(p.name).includes(nq)), [persons, nq]);
  const eventList = useMemo(() => [...events].sort((a, b) => a.year - b.year).filter((e) => !nq || normalize(`${e.title} ${e.dateLabel}`).includes(nq)), [events, nq]);

  const del = async (what: string, fn: () => void) => {
    if (!(await confirm({ title: 'Жою', message: `«${what}» жойылсын ба?`, confirmLabel: 'Жою', destructive: true }))) return;
    fn();
    toast('Жойылды', 'info');
  };

  return (
    <Screen
      title="Атлас және энциклопедия"
      subtitle={`${persons.length} тұлға · ${events.length} оқиға · ${maps.length} карта`}
      back={!wide}
      width="wide"
      headerRight={
        tab !== 'markers' || map ? <GlassButton title="Қосу" icon={Plus} size="sm" onPress={() => (tab === 'persons' ? setEditPerson('new') : tab === 'events' ? setEditEvent('new') : setEditMarker('new'))} /> : undefined
      }
    >
      <GlassSegmentedControl<Tab>
        segments={[
          { key: 'persons', label: 'Тұлғалар', icon: Users },
          { key: 'events', label: 'Оқиғалар', icon: CalendarClock },
          { key: 'markers', label: 'Карта нысандары', icon: MapPin },
        ]}
        value={tab}
        onChange={setTab}
        scrollable
      />
      {tab !== 'markers' ? <GlassSearchBar value={q} onChangeText={setQ} placeholder="Іздеу" style={{ marginTop: spacing.md }} /> : null}
      <View style={{ marginTop: spacing.md }}>
        {tab === 'persons' && !personList.length ? (
          <EmptyState icon={Users} title={nq ? 'Тұлға табылмады' : 'Тұлғалар әлі қосылмаған'} />
        ) : tab === 'events' && !eventList.length ? (
          <EmptyState icon={CalendarClock} title={nq ? 'Оқиға табылмады' : 'Оқиғалар әлі қосылмаған'} />
        ) : tab === 'markers' && !map ? (
          <EmptyState icon={MapPin} title="Карта әлі жоқ" message="Нысандар картаға қойылады, сондықтан алдымен карта керек." />
        ) : tab === 'persons' ? (
          <GlassCard padding={spacing.sm}>
            {personList.map((p) => (
              <ListRow
                key={p.id}
                title={p.name}
                subtitle={`${personKindLabel[p.kind]} · ${p.years}`}
                onPress={() => setEditPerson(p)}
                right={
                  <Row>
                    <GlassIconButton icon={Pencil} label="Өңдеу" size={30} onPress={() => setEditPerson(p)} />
                    <GlassIconButton icon={Trash2} label="Жою" size={30} onPress={() => del(p.name, () => useContent.getState().deletePerson(p.id))} />
                  </Row>
                }
              />
            ))}
          </GlassCard>
        ) : tab === 'events' ? (
          <GlassCard padding={spacing.sm}>
            {eventList.map((e) => (
              <ListRow
                key={e.id}
                title={e.title}
                subtitle={e.dateLabel}
                onPress={() => setEditEvent(e)}
                right={
                  <Row>
                    <GlassIconButton icon={Pencil} label="Өңдеу" size={30} onPress={() => setEditEvent(e)} />
                    <GlassIconButton icon={Trash2} label="Жою" size={30} onPress={() => del(e.title, () => useContent.getState().deleteEvent(e.id))} />
                  </Row>
                }
              />
            ))}
          </GlassCard>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs, paddingBottom: spacing.md }}>
              {maps.map((m) => (
                <Chip key={m.id} size="sm" label={m.title} selected={mapId === m.id} tone={mapId === m.id ? 'accent' : 'neutral'} onPress={() => setMapId(m.id)} />
              ))}
            </ScrollView>
            {map ? (
              <>
                <SchematicMap map={map} height={wide ? 420 : 280} onSelectMarker={(id) => setEditMarker(map.markers.find((x) => x.id === id) ?? null)} />
                <GlassCard padding={spacing.sm} style={{ marginTop: spacing.md }}>
                  {map.markers.map((m) => (
                    <ListRow
                      key={m.id}
                      title={m.name}
                      subtitle={`${markerKindLabel[m.kind]} · ${m.lat.toFixed(1)}° с.е., ${m.lon.toFixed(1)}° ш.б.`}
                      onPress={() => setEditMarker(m)}
                      right={<GlassIconButton icon={Trash2} label="Жою" size={30} onPress={() => del(m.name, () => useContent.getState().deleteMarker(map.id, m.id))} />}
                    />
                  ))}
                </GlassCard>
              </>
            ) : null}
          </>
        )}
      </View>
      <PersonSheet value={editPerson} onClose={() => setEditPerson(null)} />
      <EventSheet value={editEvent} onClose={() => setEditEvent(null)} />
      <MarkerSheet value={editMarker} mapId={mapId} onClose={() => setEditMarker(null)} />
    </Screen>
  );
}

function ModuleChips({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const modules = useContent((s) => s.modules);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
      {modules.map((m) => (
        <Chip key={m.id} size="sm" label={`${m.order}. ${m.title}`} selected={value === m.id} tone={value === m.id ? 'accent' : 'neutral'} onPress={() => onChange(m.id)} />
      ))}
    </ScrollView>
  );
}

const personSchema = z.object({
  name: z.string().trim().min(3, 'Есімін енгізіңіз'),
  kind: z.enum(['khan', 'batyr', 'biy', 'political', 'scientist', 'poet', 'ruler', 'hero']),
  years: z.string().trim().min(2, 'Өмір жылдарын енгізіңіз'),
  period: z.string().trim().min(2, 'Кезеңді енгізіңіз'),
  moduleId: z.string().min(1),
  summary: z.string().trim().min(10, 'Қысқаша сипаттама кемінде 10 таңба'),
  biography: z.string().trim().min(20, 'Өмірбаян кемінде 20 таңба'),
  significance: z.string().trim().min(10, 'Тарихи маңызы кемінде 10 таңба'),
});
type PersonForm = z.infer<typeof personSchema>;

function PersonSheet({ value, onClose }: { value: HistoricalPerson | 'new' | null; onClose: () => void }) {
  const existing = value && value !== 'new' ? value : undefined;
  return (
    <GlassBottomSheet visible={!!value} onClose={onClose} title={existing ? 'Тұлғаны өңдеу' : 'Жаңа тұлға'} maxHeightRatio={0.92}>
      {value ? <PersonFormView key={existing?.id ?? 'new'} existing={existing} onDone={onClose} /> : null}
    </GlassBottomSheet>
  );
}

function PersonFormView({ existing, onDone }: { existing?: HistoricalPerson; onDone: () => void }) {
  const modules = useContent((s) => s.modules);
  const { control, handleSubmit, formState, setValue } = useForm<PersonForm>({
    resolver: zodResolver(personSchema),
    defaultValues: {
      name: existing?.name ?? '',
      kind: existing?.kind ?? 'batyr',
      years: existing?.years ?? '',
      period: existing?.period ?? '',
      moduleId: existing?.moduleId ?? modules[0]?.id ?? '',
      summary: existing?.summary ?? '',
      biography: existing?.biography.join('\n\n') ?? '',
      significance: existing?.significance ?? '',
    },
  });
  const kind = useWatch({ control, name: 'kind' });
  const e = formState.errors;
  const save = handleSubmit((v) => {
    useContent.getState().upsertPerson({
      id: existing?.id ?? uid('p'),
      name: v.name.trim(),
      kind: v.kind as PersonKind,
      years: v.years.trim(),
      period: v.period.trim(),
      moduleId: v.moduleId,
      summary: v.summary.trim(),
      biography: v.biography.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean),
      dates: existing?.dates ?? [],
      significance: v.significance.trim(),
      relatedIds: existing?.relatedIds ?? [],
      portrait: 'monogram',
    });
    toast('Сақталды', 'success');
    onDone();
  });
  return (
    <View style={{ gap: spacing.md }}>
      <Controller control={control} name="name" render={({ field }) => <TextField label="Есімі" value={field.value} onChangeText={field.onChange} error={e.name?.message} />} />
      <Row wrap>
        {(Object.keys(personKindLabel) as PersonKind[]).map((k) => (
          <Chip key={k} size="sm" label={personKindLabel[k]} selected={kind === k} tone={kind === k ? 'accent' : 'neutral'} onPress={() => setValue('kind', k)} />
        ))}
      </Row>
      <Controller control={control} name="years" render={({ field }) => <TextField label="Өмір жылдары" value={field.value} onChangeText={field.onChange} error={e.years?.message} placeholder="1711–1781" />} />
      <Controller control={control} name="period" render={({ field }) => <TextField label="Кезең" value={field.value} onChangeText={field.onChange} error={e.period?.message} />} />
      <Controller control={control} name="moduleId" render={({ field }) => <ModuleChips value={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="summary" render={({ field }) => <TextField label="Қысқаша" multiline value={field.value} onChangeText={field.onChange} error={e.summary?.message} />} />
      <Controller control={control} name="biography" render={({ field }) => <TextField label="Өмірбаяны (абзацтарды бос жолмен бөліңіз)" multiline value={field.value} onChangeText={field.onChange} error={e.biography?.message} />} />
      <Controller control={control} name="significance" render={({ field }) => <TextField label="Тарихи маңызы" multiline value={field.value} onChangeText={field.onChange} error={e.significance?.message} />} />
      <Notice tone="muted" text="Түпнұсқа портрет қосылмайды — тұлға монограммамен көрсетіледі. Нақты суреттерді тек авторлық құқығы рұқсат етілген жағдайда қосыңыз." />
      <GlassButton title="Сақтау" full onPress={save} />
    </View>
  );
}

const eventSchema = z.object({
  year: z.string().regex(/^-?\d{1,7}$/, 'Жыл сан болуы керек (б.з.б. үшін минус таңбасы)'),
  dateLabel: z.string().trim().min(1, 'Датаны енгізіңіз'),
  title: z.string().trim().min(3, 'Атауын енгізіңіз'),
  period: z.enum(['ancient', 'turkic', 'medieval', 'khanate', 'empire', 'soviet', 'independent']),
  moduleId: z.string().min(1),
  description: z.string().trim().min(10, 'Сипаттама кемінде 10 таңба'),
});
type EventForm = z.infer<typeof eventSchema>;

function EventSheet({ value, onClose }: { value: HistoricalEvent | 'new' | null; onClose: () => void }) {
  const existing = value && value !== 'new' ? value : undefined;
  return (
    <GlassBottomSheet visible={!!value} onClose={onClose} title={existing ? 'Оқиғаны өңдеу' : 'Жаңа оқиға'} maxHeightRatio={0.92}>
      {value ? <EventFormView key={existing?.id ?? 'new'} existing={existing} onDone={onClose} /> : null}
    </GlassBottomSheet>
  );
}

function EventFormView({ existing, onDone }: { existing?: HistoricalEvent; onDone: () => void }) {
  const modules = useContent((s) => s.modules);
  const { control, handleSubmit, formState, setValue } = useForm<EventForm>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      year: existing ? String(existing.year) : '',
      dateLabel: existing?.dateLabel ?? '',
      title: existing?.title ?? '',
      period: existing?.period ?? 'khanate',
      moduleId: existing?.moduleId ?? modules[0]?.id ?? '',
      description: existing?.description ?? '',
    },
  });
  const period = useWatch({ control, name: 'period' });
  const e = formState.errors;
  const save = handleSubmit((v) => {
    useContent.getState().upsertEvent({
      id: existing?.id ?? uid('ev'),
      year: Number(v.year),
      dateLabel: v.dateLabel.trim(),
      title: v.title.trim(),
      period: v.period as PeriodId,
      moduleId: v.moduleId,
      description: v.description.trim(),
      personIds: existing?.personIds ?? [],
    });
    toast('Сақталды', 'success');
    onDone();
  });
  return (
    <View style={{ gap: spacing.md }}>
      <Row gap={spacing.sm}>
        <View style={{ flex: 1 }}>
          <Controller control={control} name="year" render={({ field }) => <TextField label="Жыл (сұрыптау үшін)" value={field.value} onChangeText={field.onChange} keyboardType="numbers-and-punctuation" error={e.year?.message} />} />
        </View>
        <View style={{ flex: 1 }}>
          <Controller control={control} name="dateLabel" render={({ field }) => <TextField label="Көрсетілетін дата" value={field.value} onChangeText={field.onChange} error={e.dateLabel?.message} placeholder="1465 ж." />} />
        </View>
      </Row>
      <Controller control={control} name="title" render={({ field }) => <TextField label="Атауы" value={field.value} onChangeText={field.onChange} error={e.title?.message} />} />
      <Row wrap>
        {PERIODS.map((p) => (
          <Chip key={p.id} size="sm" label={p.title} selected={period === p.id} tone={period === p.id ? 'accent' : 'neutral'} onPress={() => setValue('period', p.id)} />
        ))}
      </Row>
      <Controller control={control} name="moduleId" render={({ field }) => <ModuleChips value={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="description" render={({ field }) => <TextField label="Сипаттама" multiline value={field.value} onChangeText={field.onChange} error={e.description?.message} />} />
      <GlassButton title="Сақтау" full onPress={save} />
    </View>
  );
}

const markerSchema = z.object({
  name: z.string().trim().min(2, 'Атауын енгізіңіз'),
  kind: z.enum(['city', 'event', 'site']),
  lon: z.string().refine((v) => !isNaN(Number(v)) && Number(v) >= MAP_VIEW.minLon && Number(v) <= MAP_VIEW.maxLon, `Бойлық ${MAP_VIEW.minLon}–${MAP_VIEW.maxLon} аралығында`),
  lat: z.string().refine((v) => !isNaN(Number(v)) && Number(v) >= MAP_VIEW.minLat && Number(v) <= MAP_VIEW.maxLat, `Ендік ${MAP_VIEW.minLat}–${MAP_VIEW.maxLat} аралығында`),
  year: z.string(),
  info: z.string().trim().min(5, 'Сипаттама кемінде 5 таңба'),
});
type MarkerForm = z.infer<typeof markerSchema>;

function MarkerSheet({ value, mapId, onClose }: { value: MapMarker | 'new' | null; mapId: string; onClose: () => void }) {
  const existing = value && value !== 'new' ? value : undefined;
  return (
    <GlassBottomSheet visible={!!value} onClose={onClose} title={existing ? 'Нысанды өңдеу' : 'Жаңа нысан'} maxHeightRatio={0.9}>
      {value ? <MarkerFormView key={existing?.id ?? 'new'} existing={existing} mapId={mapId} onDone={onClose} /> : null}
    </GlassBottomSheet>
  );
}

function MarkerFormView({ existing, mapId, onDone }: { existing?: MapMarker; mapId: string; onDone: () => void }) {
  const { control, handleSubmit, formState, setValue } = useForm<MarkerForm>({
    resolver: zodResolver(markerSchema),
    defaultValues: {
      name: existing?.name ?? '',
      kind: existing?.kind ?? 'city',
      lon: existing ? String(existing.lon) : '68.0',
      lat: existing ? String(existing.lat) : '48.0',
      year: existing?.year ?? '',
      info: existing?.info ?? '',
    },
  });
  const kind = useWatch({ control, name: 'kind' });
  const e = formState.errors;
  const save = handleSubmit((v) => {
    useContent.getState().upsertMarker(mapId, { id: existing?.id ?? uid('mk'), name: v.name.trim(), kind: v.kind, lon: Number(v.lon), lat: Number(v.lat), year: v.year.trim() || undefined, info: v.info.trim() });
    toast('Сақталды', 'success');
    onDone();
  });
  return (
    <View style={{ gap: spacing.md }}>
      <Controller control={control} name="name" render={({ field }) => <TextField label="Атауы" value={field.value} onChangeText={field.onChange} error={e.name?.message} />} />
      <Row wrap>
        {(['city', 'event', 'site'] as const).map((k) => (
          <Chip key={k} size="sm" label={markerKindLabel[k]} selected={kind === k} tone={kind === k ? 'accent' : 'neutral'} onPress={() => setValue('kind', k)} />
        ))}
      </Row>
      <Row gap={spacing.sm}>
        <View style={{ flex: 1 }}>
          <Controller control={control} name="lat" render={({ field }) => <TextField label="Ендік (°)" value={field.value} onChangeText={field.onChange} keyboardType="decimal-pad" error={e.lat?.message} />} />
        </View>
        <View style={{ flex: 1 }}>
          <Controller control={control} name="lon" render={({ field }) => <TextField label="Бойлық (°)" value={field.value} onChangeText={field.onChange} keyboardType="decimal-pad" error={e.lon?.message} />} />
        </View>
      </Row>
      <Controller control={control} name="year" render={({ field }) => <TextField label="Жыл / кезең (міндетті емес)" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="info" render={({ field }) => <TextField label="Сипаттама" multiline value={field.value} onChangeText={field.onChange} error={e.info?.message} />} />
      <Text variant="caption" tone="muted">
        Координаттар схемалық картаға шамамен түсіріледі.
      </Text>
      <GlassButton title="Сақтау" full onPress={save} />
    </View>
  );
}
