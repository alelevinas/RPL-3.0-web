import { describe, it, expect, vi, beforeEach } from "vitest";
import * as submissionsService from "@/services/submissionsService";
import * as requestModule from "@/lib/request";

vi.mock("@/lib/request", () => ({
  request: vi.fn(),
}));

const mockRequest = vi.mocked(requestModule.request);

beforeEach(() => {
  mockRequest.mockReset();
});

describe("submit", () => {
  it("sends FormData (not JSON body)", async () => {
    mockRequest.mockResolvedValue({ id: 1 });

    await submissionsService.submit(1, 2, { "main.c": "#include <stdio.h>" });

    const call = mockRequest.mock.calls[0][0];
    expect(call.formData).toBeInstanceOf(FormData);
    expect(call.body).toBeUndefined();
  });

  it("appends each file as submission_files with the correct filename", async () => {
    mockRequest.mockResolvedValue({ id: 1 });

    await submissionsService.submit(1, 2, { "main.c": "int main(){}", "lib.c": "void foo(){}" });

    const fd = mockRequest.mock.calls[0][0].formData as FormData;
    const files = fd.getAll("submission_files") as File[];
    const names = files.map((f) => f.name).sort();
    expect(names).toEqual(["lib.c", "main.c"]);
  });

  it("POSTs to the correct submissions URL", async () => {
    mockRequest.mockResolvedValue({ id: 1 });

    await submissionsService.submit(3, 7, { "sol.py": "print(1)" });

    const call = mockRequest.mock.calls[0][0];
    expect(call.method).toBe("POST");
    expect(call.url).toContain("/courses/3/activities/7/submissions");
  });
});

describe("get", () => {
  it("GETs from /courses/{courseId}/submissions/{submissionId}/result", async () => {
    mockRequest.mockResolvedValue({ id: 5, submission_status: "SUCCESS" });

    await submissionsService.get(3, 7, 5);

    const call = mockRequest.mock.calls[0][0];
    expect(call.method).toBe("GET");
    expect(call.url).toContain("/courses/3/submissions/5/result");
    expect(call.url).not.toContain("/activities/");
  });
});

describe("reprocessAll", () => {
  it("POSTs to /submissions/reprocessAll", async () => {
    mockRequest.mockResolvedValue([]);

    await submissionsService.reprocessAll();

    const call = mockRequest.mock.calls[0][0];
    expect(call.method).toBe("POST");
    expect(call.url).toContain("/submissions/reprocessAll");
  });

  it("returns the list of requeued submissions", async () => {
    const fakeList = [{ id: 1 }, { id: 2 }];
    mockRequest.mockResolvedValue(fakeList);

    const result = await submissionsService.reprocessAll();

    expect(result).toEqual(fakeList);
  });
});

describe("watchStatus", () => {
  const streamOf = (text: string) =>
    new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(text));
        controller.close();
      },
    }));

  it("reports a server timeout as reason 'timeout'", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      streamOf('event: timeout\ndata: {"detail": "Timed out waiting for result"}\n\n'),
    ));
    const onError = vi.fn();
    submissionsService.watchStatus(1, 2, vi.fn(), vi.fn(), onError);
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith("timeout"));
    vi.unstubAllGlobals();
  });

  it("reports a failed stream request as reason 'error'", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 503 })));
    const onError = vi.fn();
    submissionsService.watchStatus(1, 2, vi.fn(), vi.fn(), onError);
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith("error"));
    vi.unstubAllGlobals();
  });
});

describe("getFinalSolutions", () => {
  it("reads the files of every definitive solution, without the metadata file, and says which is the user's", async () => {
    mockRequest.mockResolvedValueOnce({ submission_rplfile_ids: [4, 9], own_submission_rplfile_ids: [4] });
    mockRequest.mockResolvedValueOnce([{ "main.c": "a", files_metadata: "{}" }, { "main.c": "b" }]);

    expect(await submissionsService.getFinalSolutions(3, 7)).toEqual([
      { files: { "main.c": "a" }, mine: true }, { files: { "main.c": "b" }, mine: false },
    ]);
    expect(mockRequest.mock.calls[0][0].url).toContain("/courses/3/activities/7/allFinalSubmissions");
    expect(mockRequest.mock.calls[1][0].url).toContain("/courses/3/extractedRPLFilesForStudent/4,9");
  });

  it("asks for no files when nobody marked one", async () => {
    mockRequest.mockResolvedValueOnce({ submission_rplfile_ids: [] });
    expect(await submissionsService.getFinalSolutions(3, 7)).toEqual([]);
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });
});
