import { FILE_DISPLAY_MODE } from "@/types";
import type { FilesMetadata, SubmissionResult } from "@/types";

// The API returns them in no set order (in practice, oldest first).
export function newestFirst(submissions: SubmissionResult[]): SubmissionResult[] {
  return [...submissions].sort(
    (a, b) => Date.parse(b.submission_date) - Date.parse(a.submission_date) || b.id - a.id,
  );
}

/**
 * The editor's files after loading a past submission. Files the student cannot edit keep the
 * activity's current version, and files they cannot delete are never missing.
 */
export function filesFromSubmission(
  submitted: Record<string, string>,
  current: Record<string, string>,
  metadata: FilesMetadata,
): Record<string, string> {
  const files = { ...submitted };
  for (const [name, content] of Object.entries(current)) {
    const display = metadata[name]?.display;
    const cannotEdit = display === FILE_DISPLAY_MODE.READ || display === FILE_DISPLAY_MODE.HIDDEN;
    const cannotDelete = display === FILE_DISPLAY_MODE.WRITE_CANT_DELETE;
    if (cannotEdit || (cannotDelete && !(name in files))) files[name] = content;
  }
  return files;
}
