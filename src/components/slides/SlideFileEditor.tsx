/** Teacher and admin control: attach, check, replace or remove a lesson's presentation file. */
import { Eye, Presentation, RefreshCw, Trash2, Upload } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { formatBytes } from '@/services/offline';
import { detachSlideFile, uploadSlideFile } from '@/services/slides';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { Lesson } from '@/types/models';
import { GlassButton } from '../glass/GlassButton';
import { GlassIconButton } from '../glass/GlassIconButton';
import { ListRow, Row } from '../ui/primitives';
import { SlideFullScreen } from './SlideFileView';

export function SlideFileEditor({ lesson }: { lesson: Lesson }) {
  const file = lesson.slideFile;
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);

  const upload = async () => {
    setBusy(true);
    try {
      const result = await uploadSlideFile(lesson.id);
      if (result === 'saved') toast('Слайд жүктелді', 'success');
      else if (result !== 'canceled') toast(result.error, 'error');
    } catch {
      toast('Файл сақталмады. Құрылғыда бос орын бар-жоғын тексеріңіз.', 'error');
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!file) return;
    if (!(await confirm({ title: 'Слайдты алып тастау', message: `«${file.name}» осы сабақтан жойылады.`, confirmLabel: 'Жою', destructive: true }))) return;
    await detachSlideFile(lesson);
    toast('Слайд алынды', 'info');
  };

  return (
    <View style={{ marginTop: spacing.sm }}>
      {file ? (
        <>
          <ListRow
            title={file.name}
            subtitle={`${file.kind.toUpperCase()} · ${formatBytes(file.sizeBytes)}`}
            icon={Presentation}
            iconColor={colors.accentStrong}
            right={<GlassIconButton icon={Trash2} label="Слайдты жою" size={34} onPress={remove} />}
          />
          <Row wrap>
            <GlassButton title="Қарау" icon={Eye} size="sm" variant="secondary" onPress={() => setPreview(true)} testID="slide-preview" />
            <GlassButton title="Ауыстыру" icon={RefreshCw} size="sm" variant="ghost" onPress={upload} disabled={busy} testID="slide-replace" />
          </Row>
        </>
      ) : (
        <GlassButton title="Слайд жүктеу (PPTX, PDF)" icon={Upload} size="sm" variant="secondary" style={{ alignSelf: 'flex-start' }} onPress={upload} disabled={busy} testID="slide-upload" />
      )}
      {file && preview ? <SlideFullScreen file={file} onClose={() => setPreview(false)} /> : null}
    </View>
  );
}
