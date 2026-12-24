import { router } from 'expo-router';
import { Award, CheckCircle2, Circle, FileDown, FlaskConical, ShieldAlert } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassButton, GlassCard, ProgressBar } from '@/components/glass';
import { LogoMark } from '@/components/illustrations/Logo';
import { DemoBadge, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { certificateEligibility, certificateNumber } from '@/domain/certificate';
import { orderedLessons } from '@/domain/unlocking';
import { formatDate } from '@/domain/time';
import { haptic } from '@/services/haptics';
import { startUnt } from '@/services/testing';
import { certificateHtml, exportPdf } from '@/services/pdf';
import { nowMs, useContent, useCurrentUser, useLearning, useSettings, useUserAttempts, useUserProgress } from '@/store';
import { toast } from '@/store/ui';
import { alpha, colors, ink, radius, spacing } from '@/theme/tokens';
import type { Certificate } from '@/types/models';

export default function CertificateScreen() {
  const user = useCurrentUser();
  const userId = user?.id ?? '';
  const lessons = useContent((s) => s.lessons);
  const modules = useContent((s) => s.modules);
  const course = useContent((s) => s.course);
  const progress = useUserProgress(userId);
  const attempts = useUserAttempts(userId);
  const rules = useSettings((s) => s.certRules);
  const cert = useLearning((s) => s.certificates.find((c) => c.userId === userId));
  const [busy, setBusy] = useState(false);
  const published = useMemo(() => orderedLessons(modules, lessons).map((l) => l.id), [modules, lessons]);
  const elig = certificateEligibility(published, progress, attempts, rules);

  const issue = () => {
    if (!user) return;
    const issuedAt = new Date(nowMs()).toISOString();
    const c: Certificate = {
      id: `cert-${userId}`,
      userId,
      number: certificateNumber(userId, issuedAt),
      studentName: user.fullName,
      courseTitle: course.title,
      issuedAt,
      finalScore: elig.bestFinal ?? 0,
      demo: true,
    };
    useLearning.getState().issueCertificate(c);
    haptic.success();
    toast('Демо сертификат берілді', 'success');
  };

  const download = async (c: Certificate) => {
    setBusy(true);
    try {
      const r = await exportPdf(certificateHtml(c), `TARIH360-sertifikat-${c.number}`);
      toast(r === 'printed' ? 'Басып шығару терезесінде «PDF ретінде сақтау» таңдаңыз' : 'PDF дайын', 'success');
    } catch {
      toast('PDF жасау мүмкін болмады', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Сертификат">
      {cert ? (
        <>
          <View style={{ borderRadius: radius.xl, padding: 3, backgroundColor: alpha('accent', 0.35) }}>
            <View style={{ borderRadius: radius.xl - 2, backgroundColor: colors.bg, padding: spacing.xxl, alignItems: 'center', borderWidth: 1, borderColor: ink(0.08) }}>
              <LogoMark size={56} />
              <Text variant="micro" tone="accentStrong" style={{ marginTop: spacing.md, letterSpacing: 2 }}>
                СЕРТИФИКАТ
              </Text>
              <Text variant="caption" tone="secondary" align="center" style={{ marginTop: spacing.lg }}>
                Осы сертификат
              </Text>
              <Text variant="title" align="center" style={{ marginTop: 4 }}>
                {cert.studentName}
              </Text>
              <Text variant="callout" tone="secondary" align="center" style={{ marginTop: spacing.sm }}>
                «{cert.courseTitle}» курсын толық аяқтағанын растайды
              </Text>
              <Row style={{ marginTop: spacing.xl }} gap={spacing.xl}>
                <View style={{ alignItems: 'center' }}>
                  <Text variant="h3">{cert.finalScore}%</Text>
                  <Text variant="micro" tone="muted">
                    ҚОРЫТЫНДЫ
                  </Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text variant="h3">{formatDate(cert.issuedAt, true)}</Text>
                  <Text variant="micro" tone="muted">
                    БЕРІЛГЕН КҮНІ
                  </Text>
                </View>
              </Row>
              <Text variant="caption" tone="muted" style={{ marginTop: spacing.lg }}>
                № {cert.number}
              </Text>
              <DemoBadge label="Демо · заңды күші жоқ" style={{ marginTop: spacing.md }} />
            </View>
          </View>
          <GlassButton title="PDF жүктеу" icon={FileDown} size="lg" full loading={busy} style={{ marginTop: spacing.xl }} onPress={() => download(cert)} testID="cert-pdf" />
          <Notice icon={ShieldAlert} tone="warning" style={{ marginTop: spacing.lg }} text="Бұл прототиптегі демонстрациялық сертификат. Ол ресми құжат емес және ҰБТ ұйымдастырушыларымен байланысты емес." />
        </>
      ) : (
        <>
          <GlassCard variant={elig.eligible ? 'accent' : 'glass'}>
            <Row gap={spacing.md}>
              <Award size={36} color={elig.eligible ? colors.warning : colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Text variant="h3">{elig.eligible ? 'Сертификат алуға дайынсыз!' : 'Сертификат әлі қолжетімсіз'}</Text>
                <Text variant="caption" tone="secondary">
                  Шарттар: сабақтардың {rules.minCompletion}% аяқтау және ҰБТ сынағынан кемінде {rules.minFinalScore}%
                </Text>
              </View>
            </Row>
          </GlassCard>
          <SectionHeader title="Талаптар" />
          <GlassCard>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="callout" weight="600">
                Сабақтарды аяқтау
              </Text>
              <Text variant="callout" weight="700">
                {elig.completionPercent}% / {rules.minCompletion}%
              </Text>
            </Row>
            <ProgressBar value={elig.completionPercent / 100} style={{ marginTop: spacing.sm }} color={elig.completionPercent >= rules.minCompletion ? colors.success : undefined} />
            <Row style={{ justifyContent: 'space-between', marginTop: spacing.xl }}>
              <Text variant="callout" weight="600">
                ҰБТ сынағының үздік нәтижесі
              </Text>
              <Text variant="callout" weight="700">
                {elig.bestFinal != null ? `${elig.bestFinal}%` : '—'} / {rules.minFinalScore}%
              </Text>
            </Row>
            <ProgressBar value={(elig.bestFinal ?? 0) / 100} style={{ marginTop: spacing.sm }} color={(elig.bestFinal ?? 0) >= rules.minFinalScore ? colors.success : undefined} />
          </GlassCard>
          {elig.missing.length ? (
            <GlassCard padding={spacing.sm} style={{ marginTop: spacing.md }}>
              {elig.missing.map((m) => (
                <ListRow key={m} title={m} icon={Circle} iconColor={colors.textMuted} />
              ))}
            </GlassCard>
          ) : (
            <GlassCard padding={spacing.sm} style={{ marginTop: spacing.md }}>
              <ListRow title="Барлық шарт орындалды" icon={CheckCircle2} iconColor={colors.success} />
            </GlassCard>
          )}
          {elig.eligible ? (
            <GlassButton title="Сертификат алу" icon={Award} size="lg" full style={{ marginTop: spacing.xl }} onPress={issue} testID="cert-issue" />
          ) : (
            <GlassButton title="ҰБТ сынақ тестін тапсыру" icon={FlaskConical} variant="secondary" full style={{ marginTop: spacing.xl }} onPress={startUnt} />
          )}
          <Notice style={{ marginTop: spacing.lg }} tone="muted" text="Тексеру үшін «Демо басқару» бетінде курсты толық аяқталған күйге келтіруге болады." />
          <GlassButton title="Демо басқару" variant="ghost" size="sm" style={{ alignSelf: 'center', marginTop: spacing.sm }} onPress={() => router.push('/demo')} />
        </>
      )}
    </Screen>
  );
}
