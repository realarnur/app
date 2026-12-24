/** Every group has one announcement chat whose members always match the group (pure). */
import type { Conversation, Group } from '@/types/models';

const chatTitle = (g: Group) => `${g.name} — хабарландырулар`;

const sameMembers = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Adds missing chats, updates members and titles, and drops the chats of deleted groups. */
export function syncGroupChats(groups: Group[], conversations: Conversation[]): Conversation[] {
  const byGroup = new Map(groups.map((g) => [g.id, g]));
  const kept = conversations
    .filter((c) => c.kind !== 'group' || !c.groupId || byGroup.has(c.groupId))
    .map((c) => {
      const g = c.kind === 'group' && c.groupId ? byGroup.get(c.groupId) : undefined;
      if (!g) return c;
      const participantIds = [g.teacherId, ...g.studentIds];
      const title = chatTitle(g);
      return c.title === title && sameMembers(c.participantIds, participantIds) ? c : { ...c, title, participantIds };
    });
  const have = new Set(kept.filter((c) => c.kind === 'group').map((c) => c.groupId));
  const added = groups
    .filter((g) => !have.has(g.id))
    .map((g): Conversation => ({ id: `c-${g.id}`, kind: 'group', title: chatTitle(g), participantIds: [g.teacherId, ...g.studentIds], groupId: g.id }));
  return added.length || kept.length !== conversations.length || kept.some((c, i) => c !== conversations[i]) ? [...kept, ...added] : conversations;
}
