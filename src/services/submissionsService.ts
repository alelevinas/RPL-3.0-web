import { request } from "@/lib/request";
import { parseStartingFiles } from "@/services/activitiesService";
import { newestFirst } from "@/utils/submissions";
import type { SubmissionResult } from "@/types";

const BASE = process.env.NEXT_PUBLIC_ACTIVITIES_API_BASE_URL || "http://localhost:8001/api/v3";

export const submit = (courseId: number, activityId: number, files: Record<string, string>) => {
  const fd = new FormData();
  for (const [filename, content] of Object.entries(files)) {
    fd.append("submission_files", new File([content], filename, { type: "text/plain" }));
  }
  return request({
    url: `${BASE}/courses/${courseId}/activities/${activityId}/submissions`,
    formData: fd,
    method: "POST",
  });
};

/** The student's submissions, newest first. */
export const getAll = (courseId: number, activityId: number): Promise<SubmissionResult[]> =>
  request<SubmissionResult[]>({ url: `${BASE}/courses/${courseId}/activities/${activityId}/submissions`, method: "GET" })
    .then(newestFirst);

/** A student's submissions, for their teachers, newest first. */
export const getAllFromStudent = (courseId: number, activityId: number, studentId: number): Promise<SubmissionResult[]> =>
  request<SubmissionResult[]>({
    url: `${BASE}/courses/${courseId}/activities/${activityId}/students/${studentId}/submissions`, method: "GET",
  }).then(newestFirst);

/** The files sent in a submission, by name. */
export const getSubmittedCode = (courseId: number, rplFileId: number): Promise<Record<string, string>> =>
  request({ url: `${BASE}/courses/${courseId}/extractedRPLFileForStudent/${rplFileId}`, method: "GET" })
    .then((raw) => parseStartingFiles(raw).files);

export const get = (courseId: number, activityId: number, submissionId: number): Promise<SubmissionResult> =>
  request({ url: `${BASE}/courses/${courseId}/submissions/${submissionId}/result`, method: "GET" });

export const reprocessAll = () =>
  request({ url: `${BASE}/submissions/reprocessAll`, method: "POST" });

export function watchStatus(
  courseId: number,
  submissionId: number,
  onStatus: (status: string) => void,
  onResult: (result: SubmissionResult) => void,
  onError: (reason: "timeout" | "error") => void,
): AbortController {
  const controller = new AbortController();
  const stored = typeof window !== "undefined" ? localStorage.getItem("rpl_token") : null;
  const token = stored ? JSON.parse(stored) : null;
  const url = `${BASE}/courses/${courseId}/submissions/${submissionId}/stream`;

  (async () => {
    try {
      const res = await fetch(url, {
        headers: token?.accessToken
          ? { Authorization: `${token.tokenType} ${token.accessToken}` }
          : {},
        signal: controller.signal,
      });

      if (!res.ok || !res.body) { onError("error"); return; }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let boundary = buffer.indexOf("\n\n");
        while (boundary !== -1) {
          const block = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          let eventType = "message";
          let data = "";
          for (const line of block.split("\n")) {
            if (line.startsWith("event: ")) eventType = line.slice(7).trim();
            else if (line.startsWith("data: ")) data = line.slice(6).trim();
          }
          if (data) {
            try {
              const parsed = JSON.parse(data);
              if (eventType === "status") onStatus(parsed.status);
              else if (eventType === "result") onResult(parsed as SubmissionResult);
              else if (eventType === "timeout" || eventType === "error") onError(eventType);
            } catch { /* malformed SSE data */ }
          }
          boundary = buffer.indexOf("\n\n");
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") onError("error");
    }
  })();

  return controller;
}

/** The definitive solutions of an activity, without their authors. Refused (403) for a student who has
 * not marked their own. */
export type DefinitiveSolution = { files: Record<string, string>; mine: boolean };

/** The user's own come first. */
export const getFinalSolutions = async (courseId: number, activityId: number): Promise<DefinitiveSolution[]> => {
  const { submission_rplfile_ids: ids, own_submission_rplfile_ids: ownIds = [] } = await request<{
    submission_rplfile_ids: number[]; own_submission_rplfile_ids?: number[];
  }>({
    url: `${BASE}/courses/${courseId}/activities/${activityId}/allFinalSubmissions`, method: "GET",
  });
  if (ids.length === 0) return [];
  const raw = await request<Record<string, string>[]>({
    url: `${BASE}/courses/${courseId}/extractedRPLFilesForStudent/${ids.join(",")}`, method: "GET",
  });
  return raw.map((files, i) => ({ files: parseStartingFiles(files).files, mine: ownIds.includes(ids[i]) }));
};

export const markAsFinal = (courseId: number, activityId: number, submissionId: number) =>
  request({
    url: `${BASE}/courses/${courseId}/activities/${activityId}/submissions/${submissionId}/final`,
    method: "PUT",
  });
