import { describe, it, expect } from "vitest";
import { filesFromSubmission, newestFirst } from "@/utils/submissions";
import type { SubmissionResult } from "@/types";

const sub = (id: number, submission_date: string) => ({ id, submission_date }) as SubmissionResult;

describe("newestFirst", () => {
  it("puts the latest submission first, whatever the API's order", () => {
    const subs = [sub(1, "2026-12-28T13:39:16"), sub(3, "2026-12-28T13:39:26"), sub(2, "2026-12-28T13:39:20")];
    expect(newestFirst(subs).map((s) => s.id)).toEqual([3, 2, 1]);
  });

  it("uses the id for submissions sent in the same second", () => {
    const at = "2026-12-28T13:39:16";
    expect(newestFirst([sub(1, at), sub(2, at)]).map((s) => s.id)).toEqual([2, 1]);
  });
});

describe("filesFromSubmission", () => {
  it("replaces the student's files, dropping the ones the submission did not have", () => {
    expect(filesFromSubmission({ "main.c": "old" }, { "main.c": "new", "extra.c": "x" }, {})).toEqual({ "main.c": "old" });
  });

  it("keeps the activity's version of files the student cannot edit", () => {
    const metadata = { "lib.h": { display: "read" as const }, "main.c": { display: "read_write" as const } };
    expect(
      filesFromSubmission({ "main.c": "old", "lib.h": "v1" }, { "main.c": "new", "lib.h": "v2" }, metadata),
    ).toEqual({ "main.c": "old", "lib.h": "v2" });
  });

  it("does not lose a file that cannot be deleted", () => {
    const metadata = { "util.c": { display: "write_cant_delete" as const } };
    expect(filesFromSubmission({ "main.c": "a" }, { "util.c": "u" }, metadata)).toEqual({ "main.c": "a", "util.c": "u" });
  });
});
