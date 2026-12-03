import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

let openDialogs = [];

/**
 * A11y común para diálogos: Escape, trampa de foco, bloqueo de scroll y
 * restauración del foco al elemento que abrió el diálogo.
 */
export default function useDialogA11y(ref, { onClose, active = true } = {}) {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!active || !ref.current) return undefined;
    const panel = ref.current;
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    openDialogs.push(panel);

    function handleKeyDown(event) {
      // Solo el diálogo que está arriba responde a Escape y a la trampa de foco.
      if (openDialogs[openDialogs.length - 1] !== panel) return;

      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.from(panel.querySelectorAll(FOCUSABLE));
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    if (!panel.contains(document.activeElement)) panel.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      openDialogs = openDialogs.filter((element) => element !== panel);
      document.body.style.overflow = previousOverflow;
      if (previous && typeof previous.focus === "function") previous.focus();
    };
  }, [active, ref]);
}
