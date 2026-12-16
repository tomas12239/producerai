import { NextRequest } from "next/server";
import { handleRunwareMusicSubmission } from "@/services/runware-music-dispatch";

export async function POST(req: NextRequest) {
  return handleRunwareMusicSubmission(req);
}
