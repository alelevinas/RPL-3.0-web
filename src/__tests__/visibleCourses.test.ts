import { describe, it, expect } from "vitest";
import { visibleCourses } from "@/utils/courses";
import type { Course } from "@/types";

const make = (id: number, active: boolean, enrolled: boolean) =>
  ({ id, name: `c${id}`, active, enrolled } as unknown as Course & { enrolled: boolean });

describe("visibleCourses", () => {
  const courses = [make(1, false, false), make(2, true, false), make(3, false, true), make(4, true, true)];

  it("hides finished courses a student is not in, and lists active ones first", () => {
    expect(visibleCourses(courses, false).map((c) => c.id)).toEqual([2, 4, 3]);
  });

  it("shows every course to admins", () => {
    expect(visibleCourses(courses, true).map((c) => c.id)).toEqual([2, 4, 1, 3]);
  });
});
