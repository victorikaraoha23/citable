"use client";

import * as React from "react";
import { Dispatch } from "react";

export interface ToastProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

interface ToastProviderState {
  toasts: ToastProps[];
  toast: Dispatch<ToastProps>;
  dismiss: Dispatch<number>;
}

interface ToastProviderProps {
  children: React.ReactNode;
}

const ToastContext = React.createContext<ToastProviderState | null>(null);

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = React.useState<ToastProps[]>([]);

  const toast = (_props: ToastProps) => {
    setToasts((prev) => [...prev, _props]);
  };

  const dismiss = (_id: number) => {
    setToasts((prev) => prev.filter((_, i) => i !== _id));
  };

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

export default ToastProvider;
