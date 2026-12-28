import type { ReactNode } from "react";

export const Again = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M19 12 a7 7 0 1 1 -2.2 -5.1 M17.5 2.5 V7.3 H12.7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Pencil = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 13 L4 9.5 L11 2.5 L13.5 5 L6.5 12 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

/** A small round button beside the mic. */
export const SideButton = ({ label, onTap, children }: { label: string; onTap: () => void; children: ReactNode }) => (
  <button type="button" className="side" onClick={onTap}>
    <span className="round">{children}</span>
    {label}
  </button>
);

export const Cross = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
    <path d="M4 4 L18 18 M18 4 L4 18" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

export const Speaker = () => (
  <svg width="26" height="26" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M2 7 H6 L11 3 V17 L6 13 H2 Z" fill="currentColor" />
    <path
      d="M14 7 C15.6 8.6 15.6 11.4 14 13"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const List = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 6 H4.1 M4 12 H4.1 M4 18 H4.1 M9 6 H20 M9 12 H20 M9 18 H20" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);
