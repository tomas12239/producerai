import { NextRequest, NextResponse } from "next/server";
import { getMusicGenerationsByUserUuid } from "@/models/music-generation";
import { getUserUuid } from "@/services/user";


export async function GET(req: NextRequest) {
  try {
    // 获取当前登录用户的 UUID
    const user_uuid = await getUserUuid();
    
    if (!user_uuid) {
      return NextResponse.json(
        { success: false, error: "unauthorized" },
        { status: 401 }
      );
    }

    // 查询用户的音乐作品
    const generations = await getMusicGenerationsByUserUuid(user_uuid);

    return NextResponse.json({
      success: true,
      data: generations || [],
    });
  } catch (error) {
    console.error("Error fetching user music:", error);
    return NextResponse.json(
      { success: false, error: "internal_error" },
      { status: 500 }
    );
  }
}

