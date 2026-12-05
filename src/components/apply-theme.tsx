"use client";

import { useEffect } from "react";

export function ApplyTheme({ theme }: { theme: string }) {
  useEffect(() => {
    if (theme !== "light" && theme !== "dark") return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("meridian-theme", theme);
  }, [theme]);
  return null;
}
