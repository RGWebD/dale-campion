import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loadArchive } from "@/lib/store";
import type { Archive } from "@/lib/types";

type Mode = "dale" | "reader";

interface ArchiveContextValue {
  archive: Archive;
  mode: Mode;
  setMode: (mode: Mode) => void;
  refresh: () => Promise<void>;
  unlocked: boolean;
  unlock: (passcode: string) => Promise<boolean>;
  hasPasscode: boolean;
  setPasscode: (passcode: string | null) => Promise<void>;
}

const ArchiveContext = createContext<ArchiveContextValue | null>(null);

async function hashPasscode(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function Providers({ children }: { children: ReactNode }) {
  const [archive, setArchive] = useState<Archive | null>(null);
  const [loadError, setLoadError] = useState("");
  const [mode, setModeState] = useState<Mode>("dale");
  const [hasPasscode, setHasPasscode] = useState(false);
  const [unlocked, setUnlocked] = useState(true);

  useEffect(() => {
    const storedMode = window.localStorage.getItem("dale-mode");
    if (storedMode === "reader" || storedMode === "dale") setModeState(storedMode);
    const storedHash = window.localStorage.getItem("dale-pass");
    setHasPasscode(Boolean(storedHash));
    setUnlocked(!storedHash || window.sessionStorage.getItem("dale-unlocked") === "1");
    void loadArchive()
      .then(setArchive)
      .catch(() => setLoadError("The archive could not be opened in this browser."));
  }, []);

  const refresh = useCallback(async () => {
    setArchive(await loadArchive());
  }, []);

  const setMode = useCallback((next: Mode) => {
    setModeState(next);
    window.localStorage.setItem("dale-mode", next);
  }, []);

  const unlock = useCallback(async (passcode: string) => {
    const stored = window.localStorage.getItem("dale-pass");
    if (!stored) {
      setUnlocked(true);
      return true;
    }
    const hashed = await hashPasscode(passcode);
    const ok = hashed === stored;
    if (ok) {
      setUnlocked(true);
      window.sessionStorage.setItem("dale-unlocked", "1");
    }
    return ok;
  }, []);

  const setPasscode = useCallback(async (passcode: string | null) => {
    if (!passcode) {
      window.localStorage.removeItem("dale-pass");
      window.sessionStorage.removeItem("dale-unlocked");
      setHasPasscode(false);
      setUnlocked(true);
      return;
    }
    window.localStorage.setItem("dale-pass", await hashPasscode(passcode));
    window.sessionStorage.setItem("dale-unlocked", "1");
    setHasPasscode(true);
    setUnlocked(true);
  }, []);

  const value = useMemo(
    () =>
      archive
        ? { archive, mode, setMode, refresh, unlocked, unlock, hasPasscode, setPasscode }
        : null,
    [archive, mode, setMode, refresh, unlocked, unlock, hasPasscode, setPasscode],
  );

  if (loadError) {
    return (
      <div className="pass-gate">
        <p className="kicker">Dale Campion</p>
        <h1>Archive unavailable</h1>
        <p className="lede">{loadError}</p>
      </div>
    );
  }

  if (!value) {
    return (
      <div className="pass-gate">
        <p className="kicker">Dale Campion</p>
        <h1>Opening the archive</h1>
      </div>
    );
  }

  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
}

export function useArchive() {
  const value = useContext(ArchiveContext);
  if (!value) throw new Error("Archive context missing");
  return value;
}

export function useCanEdit() {
  const { mode, unlocked } = useArchive();
  return mode === "dale" && unlocked;
}
