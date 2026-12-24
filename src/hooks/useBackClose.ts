/**
 * Lets the Back button close an open layer (sheet, dialog, full screen) instead of leaving the page.
 * On iOS and Android `Modal` does this itself through `onRequestClose`; the browser version is in
 * `useBackClose.web.ts`.
 */
export function useBackClose(_open: boolean, _onClose: () => void): void {}
