import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';
export interface ToastItem {
  id: number;
  msg: string;
  type: ToastType;
}

interface ToastStore {
  items: ToastItem[];
  push: (msg: string, type: ToastType) => void;
}

let nextId = 1;

export const useToastStore = create<ToastStore>((set) => ({
  items: [],
  push: (msg, type) => {
    const id = nextId++;
    set((s) => ({ items: [...s.items, { id, msg, type }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((t) => t.id !== id) })), 3000);
  },
}));

/** Usable from anywhere (store actions, event handlers). */
export const toast = {
  success: (msg: string) => useToastStore.getState().push(msg, 'success'),
  error: (msg: string) => useToastStore.getState().push(msg, 'error'),
  info: (msg: string) => useToastStore.getState().push(msg, 'info'),
};
