"use client";

import type { FamilyGroup, SectionId } from "@/lib/types";
import { useCanEdit } from "./Providers";
import { useUpload } from "./UploadProvider";

export function AddButton({
  section,
  familyGroup,
  label = "+ Add",
}: {
  section: SectionId;
  familyGroup?: FamilyGroup | "";
  label?: string;
}) {
  const canEdit = useCanEdit();
  const { openUpload } = useUpload();
  if (!canEdit) return null;
  return (
    <button
      className="add-button"
      type="button"
      onClick={() => openUpload({ section, familyGroup })}
    >
      {label}
    </button>
  );
}
