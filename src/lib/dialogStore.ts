export type SheetAction = { label: string; onPress: () => void; destructive?: boolean };

export type DialogRequest =
  | { kind: 'actions'; title: string; message?: string; actions: SheetAction[] }
  | {
      kind: 'text';
      title: string;
      message: string;
      confirmLabel: string;
      fallback: string;
      onSubmit: (t: string) => void;
    };

let listener: ((d: DialogRequest) => void) | null = null;

export function openDialog(d: DialogRequest) {
  listener?.(d);
}

export function subscribeDialog(l: (d: DialogRequest) => void) {
  listener = l;
  return () => {
    if (listener === l) listener = null;
  };
}
