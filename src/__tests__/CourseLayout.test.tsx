import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import CourseLayout from "@/app/(private)/courses/[courseId]/layout";
import * as coursesService from "@/services/coursesService";

const { router, state } = vi.hoisted(() => ({
  router: { replace: vi.fn() },
  state: { profile: { id: 1, is_admin: false }, set: vi.fn() },
}));

vi.mock("next/navigation", () => ({ useParams: () => ({ courseId: "7" }), useRouter: () => router }));
vi.mock("@/lib/state", () => ({ useAppState: () => state }));
vi.mock("@/services/coursesService", () => ({ get: vi.fn(), getPermissions: vi.fn() }));

const settled = () => new Promise((r) => setTimeout(r, 20));

beforeEach(() => {
  vi.clearAllMocks();
  state.profile = { id: 1, is_admin: false };
  vi.mocked(coursesService.get).mockRejectedValue({ status: 403 });
});

describe("CourseLayout", () => {
  it("goes back to the course list when the API refuses the course", async () => {
    vi.mocked(coursesService.getPermissions).mockRejectedValue({ status: 403 });
    render(<CourseLayout>x</CourseLayout>);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/courses"));
  });

  it("stays when the request fails for another reason", async () => {
    vi.mocked(coursesService.getPermissions).mockRejectedValue({ status: 503 });
    render(<CourseLayout>x</CourseLayout>);
    await settled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("lets admins look at a course they are not in", async () => {
    state.profile = { id: 1, is_admin: true };
    vi.mocked(coursesService.getPermissions).mockRejectedValue({ status: 403 });
    render(<CourseLayout>x</CourseLayout>);
    await settled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
