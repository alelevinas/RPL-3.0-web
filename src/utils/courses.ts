import type { Course } from "@/types";

// A finished course is only listed for the people already in it (and admins): it no longer
// takes new students. Active courses come first, then finished ones.
export function visibleCourses<C extends Course & { enrolled?: boolean }>(courses: C[], isAdmin: boolean): C[] {
  return courses
    .filter((c) => c.active || c.enrolled || isAdmin)
    .sort((a, b) => Number(b.active) - Number(a.active));
}
