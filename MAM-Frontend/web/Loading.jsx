import { useLayoutEffect } from "react";

// Keep the first HTML paint and all overlapping React waits on one screen.
let pending = 0;
export default function Loading() {
  useLayoutEffect(() => {
    const screen = document.getElementById("loading-screen");
    pending++;
    screen.classList.remove("finished");
    screen.removeAttribute("aria-hidden");
    return () => {
      if (--pending === 0) {
        screen.classList.add("finished");
        screen.setAttribute("aria-hidden", "true");
      }
    };
  }, []);
  return null;
}
