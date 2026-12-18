"use client";

import * as React from "react";

export interface ToastProps {
  id: string;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export interface ToastActionElement {
  props: React.ButtonHTMLAttributes<HTMLButtonElement>;
  title: string;
}

export type ToastActionElementType = React.ReactElement<ToastActionElement>;

type Toast = {
  id: string;
  title?: string;
  description?: string;
  action?: ToastActionElementType;
};

type ToastState = {
  toasts: Toast[];
};

const TOAST_LIMIT = 1;
const TOAST_REMOVE_DELAY = 1000000;

type ActionType = {
  type: "ADD_TOAST";
  toast: Toast;
} | {
  type: "DISMISS_TOAST";
  toastId?: string;
} | {
  type: "REMOVE_TOAST";
  toastId?: string;
};

interface ToastProviderState {
  state: ToastState;
  toast: (props: Omit<Toast, "id">) => void;
  dismiss: (toastId?: string) => void;
}

const toastTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

const addToRemoveQueue = (toastId: string) => {
  if (toastTimeouts.has(toastId)) {
    return;
  }

  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId);
    dispatch({
      type: "REMOVE_TOAST",
      toastId: toastId,
    });
  }, TOAST_REMOVE_DELAY);

  toastTimeouts.set(toastId, timeout);
};

const reducer = (state: ToastState, action: ActionType): ToastState => {
  switch (action.type) {
    case "ADD_TOAST":
      return {
        ...state,
        toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT),
      } as ToastState;

    case "DISMISS_TOAST": {
      const { toastId } = action;

      if (!toastId) {
        return {
          ...state,
          toasts: [],
        } as ToastState;
      }

      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== toastId),
      } as ToastState;
    }
    case "REMOVE_TOAST": {
      if (!toastId) {
        return {
          ...state,
          toasts: [],
        } as ToastState;
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== toastId),
      } as ToastState;
    }
  }
};

let count = 0;

function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER;
  return count.toString();
}

let state: ToastState = {
  toasts: [],
};

const dispatch = (action: ActionType) => {
  state = reducer(state, action);
};

type ToastPropsFromAction = {
  type: ActionType["type"];
  toast?: ActionType["toast"];
  toastId?: ActionType["toastId"];
};

export type ToastActionElement = React.ReactElement<{
  title: string;
  props?: React.ButtonHTMLAttributes<HTMLButtonElement>;
}>;

export const ToastProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [state, setState] = React.useState<ToastState>({
    toasts: [],
  });

  const dispatch = (action: ActionType) => {
    setState((prevState) => reducer(prevState, action));
  };

  const toast = ({ ...props }: Omit<Toast, "id">) => {
    const id = genId();

    const update = (toast: Toast) =>
      dispatch({
        type: "ADD_TOAST",
        toast,
      });

    const dismiss = () => dispatch({ type: "DISMISS_TOAST", toastId: id });

    dispatch({
      type: "ADD_TOAST",
      toast: {
        ...props,
        id,
        open: true,
        onOpenChange: (open: boolean) => {
          if (!open) dismiss();
        },
      },
    });

    return {
      id: id,
      dismiss,
      update,
    };
  };

  return (
    <ToastProviderState.Provider
      value={{
        state,
        toast,
        dismiss: (toastId?: string) => dispatch({ type: "DISMISS_TOAST", toastId }),
      }}
    >
      {children}
      <div
        className="fixed top-0 z-[9999] flex max-w-full flex-col-reverse p-4 sm:absolute sm:flex-col sm:inset-10 sm:z-50 sm:max-w-[420px] md:w-full"
        aria-live="polite"
        aria-atomic="true"
      >
        {state.toasts.map(function (toast) {
          return (
            <div
              key={toast.id}
              className="relative w-full rounded-xl border border-input bg-background p-6 shadow-lg"
            >
              <div className="flex flex-col space-y-2">
                <div className="flex items-center justify-between gap-4 text-sm font-medium">
                  {toast.title && (
                    <h3 className="flex-1 font-semibold">{toast.title}</h3>
                  )}
                  {toast.description && (
                    <div className="ml-4 text-sm opacity-70">
                      {toast.description}
                    </div>
                  )}
                  {toast.action && (
                    <ToastActionElement
                      {...toast.action.props}
                      title={toast.action.title}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ToastProviderState.Provider>
  );
};

export { ToastProvider, toast, type ToastProps };
