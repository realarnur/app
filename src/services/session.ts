import { router } from 'expo-router';
import { useSession } from '@/store';
import { confirm } from '@/store/ui';

/** Confirmed sign-out; local data stays on the device. */
export function signOutFlow() {
  confirm({ title: 'Шығу керек пе?', message: 'Деректер осы құрылғыда сақталып қалады.', confirmLabel: 'Шығу', destructive: true }).then((ok) => {
    if (!ok) return;
    useSession.getState().signOut();
    router.replace('/welcome');
  });
}
