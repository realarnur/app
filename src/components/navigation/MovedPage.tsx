/**
 * Stands in for a page that moved. Its old address is still saved on devices (notifications,
 * bookmarks), so it opens the new page instead of «not found».
 */
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';

export function MovedPage({ to }: { to: Href }) {
  useEffect(() => {
    // Goes back to the tabs already open underneath instead of stacking a second copy of them.
    router.dismissTo(to);
  }, [to]);
  return null;
}
