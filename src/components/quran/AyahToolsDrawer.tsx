"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {
    if (element.getAttribute("aria-hidden") === "true") return false;
    return element.getClientRects().length > 0;
  });
}

export function AyahToolsDrawer({
  open,
  onClose,
  children,
  labelledBy = "ayah-tools-title",
  fallbackFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  labelledBy?: string;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const fallbackFocusRefRef = useRef(fallbackFocusRef);

  useEffect(() => {
    onCloseRef.current = onClose;
    fallbackFocusRefRef.current = fallbackFocusRef;
  }, [onClose, fallbackFocusRef]);

  useEffect(() => {
    if (!open) return;
    const dialogNode = dialogRef.current;
    if (!dialogNode) return;
    const dialog: HTMLDivElement = dialogNode;

    const activeElement = document.activeElement;
    restoreFocusRef.current = activeElement instanceof HTMLElement ? activeElement : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFirst = () => {
      const focusables = getFocusableElements(dialog);
      (focusables[0] ?? dialog).focus();
    };

    // Move focus into the dialog after it has rendered. Retry once to handle
    // first-open/mobile timing where focusables may not be measurable yet.
    window.requestAnimationFrame(() => {
      focusFirst();
      window.setTimeout(focusFirst, 50);
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const focusables = getFocusableElements(dialog);
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const active = document.activeElement;
      const activeIsInside = active instanceof Node && dialog.contains(active);

      if (event.shiftKey) {
        if (!activeIsInside || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!activeIsInside || active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function handleFocusIn(event: FocusEvent) {
      const target = event.target;
      if (target instanceof Node && !dialog.contains(target)) {
        focusFirst();
      }
    }

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("focusin", handleFocusIn);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("focusin", handleFocusIn);
      document.body.style.overflow = previousOverflow;

      const restoreTarget = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (restoreTarget?.isConnected) {
        restoreTarget.focus();
      } else {
        fallbackFocusRefRef.current?.current?.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80]">
      <div
        aria-hidden="true"
        onPointerDown={onClose}
        className="absolute inset-0 bg-[#2A2020]/45 backdrop-blur-[2px]"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-[1.75rem] border-t border-rosewood/20 bg-paper-light/95 shadow-2xl backdrop-blur-xl dark:border-blush/15 dark:bg-paper-dark/95 lg:inset-y-0 lg:bottom-auto lg:left-auto lg:right-0 lg:h-full lg:max-h-none lg:w-[min(420px,92vw)] lg:rounded-none lg:border-l lg:border-t-0"
      >
        <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-rosewood/25 dark:bg-blush/20 lg:hidden" />
        {children}
      </div>
    </div>
  );
}
