"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

type Props = {
  open: boolean;
  titleId: string;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
};

export function ConfirmarDialogo({
  open,
  titleId,
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
  children,
}: Props) {
  const t = useTranslations("Common");
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);

  // Mantiene la referencia a onCancel siempre actualizada, sin que el
  // efecto de abajo tenga que depender de ella.
  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  // foco al abrir y cerrar con Escape
  //
  // OJO: este efecto depende SOLO de "open" a propósito. Si "onCancel" (que
  // normalmente se pasa como función inline desde el componente padre, ej.
  // onCancel={() => setDeleteOpen(false)}) estuviera en las dependencias,
  // cada vez que el padre se re-renderice — por ejemplo, al escribir una
  // sola letra en un input dentro del diálogo — se crearía una nueva
  // función, el efecto se volvería a disparar, y dialogRef.current.focus()
  // le robaría el foco al input justo después de cada tecla, dejando al
  // usuario sin poder escribir más de un carácter seguido.
  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancelRef.current();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-lg outline-none"
      >
        <h2 id={titleId} className="mb-2 text-lg font-semibold">
          {title}
        </h2>
        <p className="mb-4 text-sm text-brown/80">{body}</p>
        {children}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded px-3 py-2 text-sm hover:bg-tan/20">
            {t("cancel")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800"
            data-cy="btn-confirmar"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
