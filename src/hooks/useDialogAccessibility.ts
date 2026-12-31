import { useEffect, RefObject } from 'react';

let activeModalLockCount = 0;
let savedBodyOverflow = '';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

/**
 * Shared accessible dialog behavior:
 * - Reference-counted body scroll lock (safe with multiple modals)
 * - Initial focus moved into the dialog panel
 * - Tab / Shift+Tab focus trap inside the dialog panel
 * - Escape key dismissal
 * - Focus restoration to the triggering element on close
 */
export function useDialogAccessibility(
  isOpen: boolean,
  panelRef: RefObject<HTMLElement | null>,
  onClose: () => void
): void {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const prevActive = document.activeElement as HTMLElement | null;

    if (activeModalLockCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeModalLockCount += 1;

    const rafId = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      if (!panel.contains(document.activeElement)) {
        const focusables = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (focusables.length > 0) {
          focusables[0].focus({ preventScroll: true });
        } else {
          panel.focus({ preventScroll: true });
        }
      }
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = (Array.from(
          panel.querySelectorAll(FOCUSABLE_SELECTOR)
        ) as HTMLElement[]).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusables.length === 0) {
          event.preventDefault();
          panel.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || !panel.contains(active) || active === first) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || !panel.contains(active) || active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown, true);
      activeModalLockCount = Math.max(0, activeModalLockCount - 1);
      if (activeModalLockCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }
      if (prevActive && typeof prevActive.focus === 'function' && prevActive.isConnected) {
        prevActive.focus({ preventScroll: true });
      }
    };
  }, [isOpen, panelRef, onClose]);
}
