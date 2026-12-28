"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAppState } from "@/lib/state";
import * as coursesService from "@/services/coursesService";

export default function CourseLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const courseId = Number(params.courseId);
  const state = useAppState();
  const router = useRouter();
  const [refusedCourseId, setRefusedCourseId] = useState<number | null>(null);

  useEffect(() => {
    if (!courseId) return;
    coursesService.get(courseId).then((c) => state.set("course", c)).catch(() => {});
    coursesService.getPermissions(courseId).then((p) => state.set("permissions", p)).catch((e) => {
      if (e?.status === 403) setRefusedCourseId(courseId);
    });
  }, [courseId]);

  // Not in the course, or still waiting to be accepted: the course list says which. Admins can look
  // at courses they are not in.
  const isAdmin = state.profile?.is_admin;
  useEffect(() => {
    if (state.profile && !isAdmin && refusedCourseId === courseId) router.replace("/courses");
  }, [refusedCourseId, courseId, state.profile, isAdmin, router]);

  return <>{children}</>;
}
