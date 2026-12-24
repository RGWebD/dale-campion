import { useEffect, useState } from "react";

export function hashHref(path: string): string {
  if (path.startsWith("#")) return path;
  return `#${path.startsWith("/") ? path : `/${path}`}`;
}

export function readHash(): string {
  const raw = window.location.hash.replace(/^#/, "");
  return raw === "" ? "/" : raw;
}

export function navigate(path: string): void {
  window.location.hash = hashHref(path);
}

export function useHashRoute(): { path: string; query: URLSearchParams } {
  const [hash, setHash] = useState(() => (typeof window === "undefined" ? "/" : readHash()));

  useEffect(() => {
    const onChange = () => setHash(readHash());
    window.addEventListener("hashchange", onChange);
    if (!window.location.hash) window.location.hash = "#/";
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const [pathname, search = ""] = hash.split("?");
  return {
    path: pathname || "/",
    query: new URLSearchParams(search),
  };
}
