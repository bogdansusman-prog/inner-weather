import { useEffect, useRef, type MouseEvent, type SyntheticEvent } from 'react';

// partea comuna a ferestrelor <dialog>: browserul tine singur focusul inauntru si inchide la Escape

// deschide / inchide fereastra adevarata cand se schimba `open` si muta focusul pe titlu
export function useDialog(open: boolean) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      titleRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return { dialogRef, titleRef };
}

// click pe fundalul intunecat (in afara cardului) inchide fereastra
export function closeOnBackdrop(onClose: () => void) {
  return (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) onClose();
  };
}

const stop = (e: SyntheticEvent) => e.stopPropagation();

// cat e deschisa fereastra, rotita si degetul nu schimba pagina din spate
export const keepScrollInside = { onWheel: stop, onTouchStart: stop, onTouchEnd: stop };
