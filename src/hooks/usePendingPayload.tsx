import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

export type PendingPayload =
  | { kind: 'file'; file: File; targetToolId: string }
  | { kind: 'text'; text: string; targetToolId: string };

interface PendingPayloadContextValue {
  payload: PendingPayload | null;
  setPendingPayload: (next: PendingPayload | null) => void;
  consumeFileForTool: (toolId: string) => File | null;
  consumeTextForTool: (toolId: string) => string | null;
}

const PendingPayloadContext = createContext<PendingPayloadContextValue | null>(null);

export function PendingPayloadProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<PendingPayload | null>(null);

  const setPendingPayload = useCallback((next: PendingPayload | null) => {
    setPayload(next);
  }, []);

  const consumeFileForTool = useCallback(
    (toolId: string): File | null => {
      if (payload?.kind === 'file' && payload.targetToolId === toolId) {
        const file = payload.file;
        setPayload(null);
        return file;
      }
      return null;
    },
    [payload],
  );

  const consumeTextForTool = useCallback(
    (toolId: string): string | null => {
      if (payload?.kind === 'text' && payload.targetToolId === toolId) {
        const text = payload.text;
        setPayload(null);
        return text;
      }
      return null;
    },
    [payload],
  );

  return (
    <PendingPayloadContext.Provider
      value={{ payload, setPendingPayload, consumeFileForTool, consumeTextForTool }}
    >
      {children}
    </PendingPayloadContext.Provider>
  );
}

export function usePendingPayload(): PendingPayloadContextValue {
  const ctx = useContext(PendingPayloadContext);
  if (!ctx) {
    throw new Error('usePendingPayload must be used inside <PendingPayloadProvider>');
  }
  return ctx;
}
