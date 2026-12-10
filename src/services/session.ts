import { router } from 'expo-router';
import { useSession } from '@/store';
import { confirm } from '@/store/ui';

/**
 * Back navigation that also works after a page refresh or an opened link on web, where there is
 * no history to pop: then it replaces the route with `fallback` instead of doing nothing.
 */
export function goBackOr(fallback: string = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}

/** Clears pushed screens above the root, then replaces the current route. */
export function resetTo(href: string) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href as never);
}

/** Confirmed sign-out; local data stays on the device. */
export function signOutFlow() {
  confirm({ title: 'Шығу керек пе?', message: 'Деректер осы құрылғыда сақталып қалады.', confirmLabel: 'Шығу', destructive: true }).then((ok) => {
    if (!ok) return;
    useSession.getState().signOut();
    resetTo('/welcome');
  });
}
