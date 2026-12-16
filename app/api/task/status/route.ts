import { NextRequest, NextResponse } from "next/server";
import { getTaskStatus } from "@/services/task";

export async function GET(req: NextRequest) {
  const generationId = req.nextUrl.searchParams.get("id");

  if (!generationId) {
    return NextResponse.json(
      { success: false, error: "generation_id_required" },
      { status: 400 }
    );
  }

  try {
    const task = await getTaskStatus(generationId);
    if (!task) {
      return NextResponse.json(
        { success: false, error: "task_not_found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: task });
  } catch (error) {
    console.error("Task status query failed:", error);
    return NextResponse.json(
      { success: false, error: "query_failed" },
      { status: 500 }
    );
  }
}
