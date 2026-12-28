import { request } from "@/lib/request";

const BASE = process.env.NEXT_PUBLIC_USERS_API_BASE_URL || "http://localhost:8000/api/v3";

export type FeedbackCategory = "problem" | "question" | "suggestion";

export const send = (data: { category: FeedbackCategory; message: string; page: string }): Promise<{ id: number }> =>
  request({ url: `${BASE}/feedback`, body: JSON.stringify(data), method: "POST" });
