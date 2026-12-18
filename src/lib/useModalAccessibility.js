import { useEffect, useRef } from 'react';

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

function getFocusableElements(container) {
  return [...container.querySelectorAll(focusableSelector)].filter((element) => (
    element.getAttribute('aria-hidden') !== 'true' && element.offsetParent !== null
  ));
}

export function useModalAccessibility({ isOpen, onClose, dialogRef, initialFocusRef }) {
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const restoreTimerRef = useRef(null);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;

    window.clearTimeout(restoreTimerRef.current);

    previousFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    const focusInitialElement = () => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      const initialFocus = initialFocusRef?.current;
      const target = initialFocus && !initialFocus.disabled
        ? initialFocus
        : getFocusableElements(dialog)[0] || dialog;
      target.focus();
    };

    const animationFrame = window.requestAnimationFrame(focusInitialElement);

    const handleKeyDown = (event) => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = getFocusableElements(dialog);
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      document.removeEventListener('keydown', handleKeyDown, true);
      const restoreFocus = () => {
        if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus();
      };

      restoreFocus();

      restoreTimerRef.current = window.setTimeout(() => {
        if (document.activeElement === document.body) restoreFocus();
      }, 250);
    };
  }, [dialogRef, initialFocusRef, isOpen]);
}
