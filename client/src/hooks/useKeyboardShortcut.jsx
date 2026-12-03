import { useEffect, useId, useRef } from "react";
import useDialogA11y from "./useDialogA11y";

// eslint-disable-next-line react-refresh/only-export-components
export default function useKeyboardShortcut(key, ctrlKey, handler) {
  useEffect(() => {
    const listener = (e) => {
      if (e.key === key && e.ctrlKey === ctrlKey && !e.repeat) {
        const tag = e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        e.preventDefault();
        handler(e);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [key, ctrlKey, handler]);
}

export function KeyboardShortcutHelp({ open, onClose }) {
  const panelRef = useRef(null);
  const titleId = useId();
  useDialogA11y(panelRef, { active: open, onClose });

  if (!open) return null;

  const items = [
    { keys: "Ctrl + N", desc: "Nuevo elemento (usuario/artículo)" },
    { keys: "Escape", desc: "Cerrar modal / menú" },
    { keys: "?", desc: "Ayuda de teclado" },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="card card-border p-6 max-w-md w-full mx-4 animate-scale-in outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id={titleId} className="text-sm font-semibold text-primary m-0">Atajos de Teclado</h2>
          <button onClick={onClose} aria-label="Cerrar ayuda de atajos" className="text-muted hover:text-muted cursor-pointer"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
        </div>
        <div className="space-y-2">
          {items.map(({ keys, desc }) => (
            <div key={keys} className="flex items-center justify-between py-1.5">
              <span className="text-sm text-muted">{desc}</span>
              <kbd className="px-2 py-1 text-xs font-mono font-medium bg-mist text-muted rounded-md border border-line">{keys}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
