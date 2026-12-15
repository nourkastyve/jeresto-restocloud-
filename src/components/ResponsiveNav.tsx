"use client";

import { useEffect, useState } from "react";

export function ResponsiveNav({ desktop, mobile }: { desktop: React.ReactNode; mobile: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 900) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <>
      <nav className="nav-links">{desktop}</nav>
      <button
        type="button"
        className="nav-toggle"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={open}
        aria-controls="site-mobile-nav"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="nav-toggle-bars"><span /><span /><span /></span>
      </button>
      <nav
        id="site-mobile-nav"
        className={`nav-mobile${open ? " open" : ""}`}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a, button")) setOpen(false);
        }}
      >
        {mobile}
      </nav>
    </>
  );
}
