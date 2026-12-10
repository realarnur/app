/** Ephemeral UI state (not persisted): confirmation dialogs and toasts. */
import { create } from 'zustand';

export interface DialogRequest {
  id: number;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** Hide the cancel button (information dialogs). */
  alertOnly?: boolean;
  resolve: (ok: boolean) => void;
}

export type ToastTone = 'info' | 'success' | 'error';
export interface ToastItem {
  id: number;
  text: string;
  tone: ToastTone;
}

interface UIState {
  dialog: DialogRequest | null;
  toasts: ToastItem[];
  openDialog: (d: Omit<DialogRequest, 'id' | 'resolve'>) => Promise<boolean>;
  closeDialog: (ok: boolean) => void;
  pushToast: (text: string, tone?: ToastTone) => void;
  dropToast: (id: number) => void;
}

let seq = 1;

export const useUI = create<UIState>()((set, get) => ({
  dialog: null,
  toasts: [],
  openDialog: (d) =>
    new Promise<boolean>((resolve) => {
      get().dialog?.resolve(false);
      set({ dialog: { ...d, id: seq++, resolve } });
    }),
  closeDialog: (ok) => {
    const d = get().dialog;
    set({ dialog: null });
    d?.resolve(ok);
  },
  pushToast: (text, tone = 'info') => {
    const id = seq++;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
    setTimeout(() => get().dropToast(id), 2800);
  },
  dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Promise-based confirmation, e.g. `if (await confirm({ title: 'Өшіру?', destructive: true })) …` */
export const confirm = (d: Omit<DialogRequest, 'id' | 'resolve'>) => useUI.getState().openDialog(d);
export const alertInfo = (title: string, message?: string) => useUI.getState().openDialog({ title, message, alertOnly: true, confirmLabel: 'Түсінікті' });
export const toast = (text: string, tone?: ToastTone) => useUI.getState().pushToast(text, tone);
