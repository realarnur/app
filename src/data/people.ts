/** Fictional demo identities. Any resemblance to real people is coincidental. */
import type { Group, StudentProfile, TeacherProfile, User } from '@/types/models';

const avatarPalette = ['#7955E9', '#A78BFA', '#34D399', '#F59E0B', '#F472B6', '#60A5FA', '#F87171', '#2DD4BF', '#C084FC', '#FBBF24'];

const firstNames = [
  'Аружан', 'Айбек', 'Дана', 'Ерасыл', 'Әсел', 'Темірлан', 'Жансая', 'Дәулет', 'Мадина', 'Арман',
  'Аяулым', 'Санжар', 'Інжу', 'Бекзат', 'Сымбат', 'Алмас', 'Балнұр', 'Нұрислам', 'Ақбота', 'Дамир',
  'Гүлназ', 'Ернар', 'Нұрай', 'Әділет', 'Томирис', 'Мейірлан', 'Алина', 'Ерлан', 'Аида', 'Қуаныш',
];
const lastNames = [
  'Серікова', 'Омаров', 'Төлегенова', 'Жақсылықов', 'Бекова', 'Нұрланов', 'Сапарова', 'Қасымов', 'Ахметова', 'Ермеков',
  'Мұратова', 'Әбдірахманов', 'Қайратова', 'Есенов', 'Сұлтанова', 'Байжанов', 'Исаева', 'Тұрсынов', 'Жұмабаева', 'Алиев',
  'Оспанова', 'Құдайбергенов', 'Рахымова', 'Сейітов', 'Мақсұтова', 'Дүйсенов', 'Ғабитова', 'Кенжебаев', 'Әлімова', 'Жүсіпов',
];
const cities = ['Алматы', 'Астана', 'Шымкент', 'Қарағанды', 'Ақтөбе', 'Тараз', 'Павлодар', 'Өскемен', 'Орал', 'Қызылорда'];

export const DEMO_STUDENT_ID = 'u-student';
export const DEMO_TEACHER_ID = 'u-teacher';
export const DEMO_ADMIN_ID = 'u-admin';

export function buildPeople(createdAt: string) {
  const users: User[] = [];
  const students: StudentProfile[] = [];

  firstNames.forEach((first, i) => {
    const id = i === 0 ? DEMO_STUDENT_ID : `u-s${String(i + 1).padStart(2, '0')}`;
    const last = lastNames[i];
    const groupId = i < 10 ? 'g-1' : i < 20 ? 'g-2' : 'g-3';
    users.push({
      id,
      role: 'student',
      fullName: `${first} ${last}`,
      displayName: `${first} ${last[0]}.`,
      phone: i === 0 ? '+77011234567' : `+7700${String(1000000 + i * 7919).slice(0, 7)}`,
      avatarColor: avatarPalette[i % avatarPalette.length],
      createdAt,
      demo: true,
    });
    students.push({
      userId: id,
      groupId,
      targetScore: i === 0 ? 17 : 12 + (i % 8),
      goal: i === 0 ? 'grant' : (['grant', 'improve', 'scratch', 'repeat'] as const)[i % 4],
      city: cities[i % cities.length],
      school: `№${(i * 13) % 90 + 5} мектеп-гимназия`,
      initialLevel: i === 0 ? 55 : null,
    });
  });

  const teachersSeed: [string, string, string, string][] = [
    [DEMO_TEACHER_ID, 'Ғалия Нұрланқызы Әбенова', 'Ғалия Нұрланқызы', 'Қазақстан тарихы пәнінің жоғары санатты мұғалімі. ҰБТ-ға дайындау тәжірибесі — 12 жыл.'],
    ['u-teacher2', 'Ерлан Бекұлы Сапаров', 'Ерлан Бекұлы', 'Тарих ғылымдарының магистрі, деректанумен жұмыс жөніндегі әдістемеші.'],
    ['u-teacher3', 'Динара Асанқызы Қалиева', 'Динара Асанқызы', 'Тарихи карталар мен хронология бойынша авторлық курстың иесі.'],
  ];
  const teachers: TeacherProfile[] = [];
  teachersSeed.forEach(([id, full, display, bio], i) => {
    users.push({ id, role: 'teacher', fullName: full, displayName: display, phone: `+7705000000${i}`, avatarColor: ['#C4B5FD', '#7DD3FC', '#F0ABFC'][i], createdAt, demo: true });
    teachers.push({ userId: id, subject: 'Қазақстан тарихы', bio, experienceYears: [12, 8, 10][i] });
  });

  users.push({
    id: DEMO_ADMIN_ID,
    role: 'admin',
    fullName: 'Марат Төлеуұлы Жанибеков',
    displayName: 'Марат Төлеуұлы',
    phone: '+77070000001',
    avatarColor: '#34D399',
    createdAt,
    demo: true,
  });

  const groups: Group[] = [
    { id: 'g-1', name: 'ҰБТ-2027 · А тобы', teacherId: DEMO_TEACHER_ID, studentIds: users.filter((u) => students.find((s) => s.userId === u.id)?.groupId === 'g-1').map((u) => u.id), createdAt },
    { id: 'g-2', name: 'ҰБТ-2027 · Б тобы', teacherId: 'u-teacher2', studentIds: students.filter((s) => s.groupId === 'g-2').map((s) => s.userId), createdAt },
    { id: 'g-3', name: 'Интенсив · кешкі топ', teacherId: 'u-teacher3', studentIds: students.filter((s) => s.groupId === 'g-3').map((s) => s.userId), createdAt },
  ];

  return { users, students, teachers, groups };
}
