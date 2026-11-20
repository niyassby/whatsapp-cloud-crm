'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { ConfirmDialog } from './confirm-dialog';

export interface ConfirmOptions {
  /** Name the thing being changed: "Delete template weekend_offer?" */
  title: string;
  /** What happens, and whether it can be undone. */
  description?: ReactNode;
  /** The button text: the same words as the action ("Delete template"). */
  confirmLabel: string;
  destructive?: boolean;
  /** For irreversible actions: the name the person must type. */
  typeToConfirm?: string;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/**
 * One confirmation dialog for the whole app, so a handler can simply
 * `if (!(await confirm({ ... }))) return;` where it used to call window.confirm.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<{
    options: ConfirmOptions;
    resolve: (answer: boolean) => void;
  } | null>(null);

  const confirm = useCallback<ConfirmFn>(
    (options) => new Promise<boolean>((resolve) => setRequest({ options, resolve })),
    [],
  );

  const settle = (answer: boolean) => {
    request?.resolve(answer);
    setRequest(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        open={request !== null}
        onOpenChange={(open) => !open && settle(false)}
        title={request?.options.title ?? ''}
        description={request?.options.description}
        confirmLabel={request?.options.confirmLabel ?? 'Confirm'}
        destructive={request?.options.destructive}
        typeToConfirm={request?.options.typeToConfirm}
        onConfirm={() => settle(true)}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm needs <ConfirmProvider> above it');
  return confirm;
}
