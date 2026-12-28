"use client";

import { useEffect } from "react";

/** The phone's own bar at the top takes the colour of the screen. The colours are in globals.css. */
export function useBarColour(tint: string) {
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(document.body).backgroundColor);
  }, [tint]);
}
