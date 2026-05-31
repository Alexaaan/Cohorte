import type { ReactNode } from "react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

export function ConfirmModal({ open, title, message, confirmLabel, onConfirm, onCancel, children }: ConfirmModalProps): JSX.Element | null {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-2xl">
        <h3 className="font-display text-lg text-cyan-100">{title}</h3>
        <p className="mt-2 text-sm text-slate-300">{message}</p>
        {children ? <div className="mt-3">{children}</div> : null}
        <div className="mt-4 flex justify-end gap-2">
          <button className="rounded-lg bg-slate-700 px-3 py-2 text-sm hover:bg-slate-600" type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="rounded-lg bg-red-700 px-3 py-2 text-sm hover:bg-red-600" type="button" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface ToastItem {
  id: string;
  tone: "success" | "error" | "info";
  message: string;
}

const TONE_CLASSES: Record<ToastItem["tone"], string> = {
  success: "border-lime-400 bg-lime-900/35 text-lime-100",
  error: "border-red-400 bg-red-900/35 text-red-100",
  info: "border-cyan-400 bg-cyan-900/35 text-cyan-100"
};

export function ToastStack({ toasts }: { toasts: ToastItem[] }): JSX.Element {
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <div key={toast.id} className={`rounded-lg border px-3 py-2 text-sm shadow-xl ${TONE_CLASSES[toast.tone]}`}>
          {toast.message}
        </div>
      ))}
    </div>
  );
}
