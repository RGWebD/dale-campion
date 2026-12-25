"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { FamilyGroup } from "@/lib/types";

export interface UploadDraft {
  section: string;
  familyGroup?: FamilyGroup | "";
  files: File[];
  /** Adds to this folder instead of starting a new one. */
  postId?: string;
}

interface UploadContextValue {
  draft: UploadDraft | null;
  toast: string;
  openUpload: (draft?: Partial<UploadDraft>) => void;
  closeUpload: () => void;
  showToast: (message: string) => void;
}

const UploadContext = createContext<UploadContextValue | null>(null);

export function UploadProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<UploadDraft | null>(null);
  const [toast, setToast] = useState("");

  const openUpload = useCallback((next?: Partial<UploadDraft>) => {
    setDraft({
      section: next?.section ?? "journal",
      familyGroup: next?.familyGroup ?? "",
      files: next?.files ?? [],
      postId: next?.postId,
    });
  }, []);

  const closeUpload = useCallback(() => setDraft(null), []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }, []);

  const value = useMemo(
    () => ({ draft, toast, openUpload, closeUpload, showToast }),
    [draft, toast, openUpload, closeUpload, showToast],
  );

  return <UploadContext.Provider value={value}>{children}</UploadContext.Provider>;
}

export function useUpload() {
  const value = useContext(UploadContext);
  if (!value) throw new Error("Upload context missing");
  return value;
}
