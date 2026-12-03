import { useId, useRef } from "react";
import useDialogA11y from "../../hooks/useDialogA11y";

export default function Modal({ open, onClose, title, children, onConfirm, confirmText = "Confirmar", cancelText = "Cancelar", confirmDanger = false, showActions = true }) {
  const panelRef = useRef(null);
  const titleId = useId();
  const descId = useId();
  useDialogA11y(panelRef, { active: open, onClose });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="relative bg-paper rounded-xl shadow-2xl max-w-md w-full mx-3 sm:mx-4 p-4 sm:p-6 animate-slide-up outline-none max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 id={titleId} className="text-base font-semibold text-primary m-0">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:text-ink cursor-pointer hover:bg-mist transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div id={descId} className={`text-sm text-muted leading-relaxed ${showActions ? "mb-6" : ""}`}>{children}</div>
        {showActions && (
          <div className="flex justify-end gap-2">
            <button onClick={onClose} className="btn-ghost">{cancelText}</button>
            <button
              onClick={() => { onConfirm?.(); onClose(); }}
              className={`inline-flex items-center min-h-11 px-5 text-sm font-medium text-white rounded-lg cursor-pointer transition-colors duration-200 ${
                confirmDanger
                  ? "bg-linear-to-r from-red-500 to-red-600 hover:shadow-md hover:shadow-red-200/50"
                  : "bg-linear-to-r from-primary to-primary-light hover:shadow-md"
              }`}
            >
              {confirmText}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
