import { useLocalSearchParams } from 'expo-router';
import { MessagesSquare, Send } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassIconButton, GlassView } from '@/components/glass';
import { EmptyState } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { dayKey, formatDate, formatTime } from '@/domain/time';
import { haptic } from '@/services/haptics';
import { useCommunity, useCurrentUserId, useUserMap } from '@/store';
import { colors, fonts, radius, spacing } from '@/theme/tokens';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useCurrentUserId();
  const conv = useCommunity((s) => s.conversations.find((c) => c.id === id));
  const all = useCommunity((s) => s.messages);
  const users = useUserMap();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const msgs = useMemo(() => all.filter((m) => m.conversationId === id), [all, id]);

  useEffect(() => {
    if (conv && msgs.some((m) => !m.readBy.includes(userId))) useCommunity.getState().markConversationRead(conv.id, userId);
  }, [conv, msgs, userId]);
  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [msgs.length]);

  if (!conv || !conv.participantIds.includes(userId)) return <Screen title="Хабарлама"><EmptyState icon={MessagesSquare} title="Сөйлесу табылмады" /></Screen>;
  const other = conv.kind === 'direct' ? users.get(conv.participantIds.find((p) => p !== userId) ?? '') : undefined;
  const title = other?.fullName ?? conv.title;
  const send = () => {
    const t = text.trim();
    if (!t) return;
    useCommunity.getState().sendMessage(conv.id, userId, t);
    haptic.light();
    setText('');
  };

  return (
    <Screen title={title} largeTitle={false} scroll={false} width="reading" nav={false}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 56}>
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: spacing.lg, gap: 6 }} keyboardDismissMode="interactive">
          <Text variant="caption" tone="muted" align="center" style={{ marginBottom: spacing.md }}>
            {conv.kind === 'group' ? `${conv.participantIds.length} қатысушы · ` : ''}Жергілікті сөйлесу · нақты уақыт режимі емес
          </Text>
          {msgs.map((m, i) => {
            const mine = m.senderId === userId;
            const showDay = i === 0 || dayKey(m.sentAt) !== dayKey(msgs[i - 1].sentAt);
            const sender = users.get(m.senderId);
            return (
              <View key={m.id}>
                {showDay ? (
                  <Text variant="micro" tone="muted" align="center" style={{ marginVertical: spacing.sm }}>
                    {formatDate(m.sentAt).toUpperCase()}
                  </Text>
                ) : null}
                <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
                  {!mine && conv.kind === 'group' ? (
                    <Text variant="micro" tone="accentStrong" style={{ marginLeft: 12, marginBottom: 2 }}>
                      {sender?.fullName}
                    </Text>
                  ) : null}
                  <View
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: radius.lg,
                      borderBottomRightRadius: mine ? 6 : radius.lg,
                      borderBottomLeftRadius: mine ? radius.lg : 6,
                      backgroundColor: mine ? colors.accent : colors.elevated,
                      borderWidth: mine ? 0 : 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text variant="body" color={mine ? colors.onAccent : undefined}>
                      {m.text}
                    </Text>
                    <Text variant="micro" tone="muted" color={mine ? colors.onAccent : undefined} align="right" style={{ marginTop: 2, opacity: 0.75 }}>
                      {formatTime(m.sentAt)}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
        <GlassView material="chrome" radius={radius.pill} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.lg, paddingRight: 5, marginBottom: Math.max(insets.bottom, spacing.md), minHeight: 50 }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Хабарлама жазу…"
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, color: colors.text, fontSize: 16, fontFamily: fonts.family, paddingVertical: 10, maxHeight: 120, outlineStyle: 'none' } as never}
            multiline
            onSubmitEditing={send}
            blurOnSubmit={false}
            accessibilityLabel="Хабарлама мәтіні"
            testID="chat-input"
          />
          <GlassIconButton icon={Send} label="Жіберу" onPress={send} disabled={!text.trim()} active={!!text.trim()} size={40} testID="chat-send" />
        </GlassView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
