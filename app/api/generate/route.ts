import { NextRequest, NextResponse } from "next/server";
import { getUserUuid } from "@/services/user";
import { getUserCredits, decreaseCredits, increaseCredits, CreditsTransType, CreditsAmount } from "@/services/credit";
import { respErr } from "@/lib/resp";
import { insertImageGeneration, ImageGenerationStatus } from "@/models/image-generation";
import { getUuid } from "@/lib/hash";
import { newStorage, base64ToArrayBuffer } from "@/lib/storage";
import { getOneYearLaterTimestr } from "@/lib/time";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";


// Rate limiting - simple in-memory counter
const DAILY_LIMIT = 10;
const requestCounts = new Map<string, { count: number; date: string }>();

function getRateLimitKey(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0] : "unknown";
  return ip;
}

function checkRateLimit(key: string): boolean {
  const today = new Date().toISOString().split("T")[0];
  const existing = requestCounts.get(key);
  
  if (!existing || existing.date !== today) {
    requestCounts.set(key, { count: 1, date: today });
    return true;
  }
  
  if (existing.count >= DAILY_LIMIT) {
    return false;
  }
  
  existing.count++;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    // User authentication - 可选，未登录用户也可以使用
    const user_uuid = await getUserUuid();

    const userCredits = user_uuid ? await getUserCredits(user_uuid) : null;
    const vpnProxyRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits?.is_recharged),
    });
    if (vpnProxyRejection) return vpnProxyRejection;

    // MVP版本：暂时移除积分检查，让未登录用户也能使用
    // TODO: 后续版本会重新启用积分系统
    if (user_uuid && userCredits) {
      if (userCredits.left_credits < CreditsAmount.GenerateCost) {
        return NextResponse.json(
          { success: false, error: "insufficient_credits" },
          { status: 402 }
        );
      }
    }

    // Rate limiting
    const rateLimitKey = getRateLimitKey(req);
    if (!checkRateLimit(rateLimitKey)) {
      return NextResponse.json(
        { success: false, error: "daily_limit_exceeded" },
        { status: 429 }
      );
    }

    const { prompt: userPrompt, imageUrl, imageUrls, style, elements, mode, aspect_ratio, size, width, height, max_images } = await req.json();

    // 检查是否有提示词
    if (!userPrompt || !userPrompt.trim()) {
      return NextResponse.json(
        { success: false, error: "prompt_required" },
        { status: 400 }
      );
    }

    // 组装多图（向后兼容 imageUrl）
    let images: string[] | undefined = undefined;
    if (Array.isArray(imageUrls)) {
      images = imageUrls.filter((u: any) => typeof u === "string" && u.length > 0);
    } else if (typeof imageUrl === "string" && imageUrl.length > 0) {
      images = [imageUrl];
    }

    // 限制最多5张
    if (images && images.length > 5) {
      return NextResponse.json(
        { success: false, error: "too_many_images" },
        { status: 400 }
      );
    }

    // Verify kie.ai API key exists
    const kieApiKey = process.env.KIE_API_KEY;
    if (!kieApiKey) {
      throw new Error('kie_api_key_missing');
    }

    // Verify webhook URL exists
    const kieWebhookUrl = process.env.KIE_WEBHOOK_URL;
    if (!kieWebhookUrl) {
      throw new Error('kie_webhook_url_missing');
    }

    // 生成记录ID
    const generationId = getUuid();

    // 判断是编辑模式还是文案生成模式
    const isEditMode = mode === "edit";
    const hasImages = images && images.length > 0;

    // 根据模式选择不同的模型
    // 编辑模式: google/nano-banana-edit (需要图片)
    // 文案转图片: google/nano-banana (不需要图片)
    // 编辑模式无图片时，也使用 google/nano-banana
    const kieModel = (isEditMode && hasImages) 
      ? "google/nano-banana-edit" 
      : "google/nano-banana";

    // 处理图片URL（将 data:URL 上传到存储）
    const storage = newStorage();
    const ensurePublicUrls = async (urls: string[]): Promise<string[]> => {
      const results: string[] = [];
      for (const u of urls) {
        if (typeof u === "string" && u.startsWith("data:")) {
          try {
            const parts = u.split(",");
            const header = parts[0] || "";
            const base64Data = parts[1] || "";
            const match = header.match(/^data:(.+?);base64$/);
            const contentType = match ? match[1] : "image/png";
            
            // 确定文件类型和扩展名
            let finalContentType = contentType;
            let ext = "png";
            
            if (contentType.includes("jpeg") || contentType.includes("jpg")) {
              finalContentType = "image/jpeg";
              ext = "jpg";
            } else if (contentType.includes("png")) {
              finalContentType = "image/png";
              ext = "png";
            } else if (contentType.includes("webp")) {
              finalContentType = "image/webp";
              ext = "webp";
            } else {
              // 默认转换为 PNG
              finalContentType = "image/png";
              ext = "png";
            }
            
            // 将 base64 转换为 ArrayBuffer
            const buffer = base64ToArrayBuffer(base64Data);
            
            // 上传到 R2 存储
            const key = `kie-inputs/${user_uuid || "anon"}/${getUuid()}.${ext}`;
            const uploaded = await storage.uploadFile({
              body: buffer,
              key,
              contentType: finalContentType,
              disposition: "inline",
            });
            
            if (uploaded?.url) {
              results.push(uploaded.url);
            }
          } catch (e) {
            console.error("upload dataurl failed:", e);
          }
        } else {
          results.push(u);
        }
      }
      return results;
    };

    // 只有在编辑模式且有图片时才需要上传图片到 R2
    let publicImageUrls: string[] | undefined = undefined;
    if (isEditMode && hasImages) {
      publicImageUrls = await ensurePublicUrls(images!);
      console.log("🖼️ [图片处理] 编辑模式，处理后图片数量:", publicImageUrls?.length || 0);
    } else {
      console.log("🖼️ [图片处理] 文案转图片模式，不需要上传图片");
    }

    // 构建不同的请求体
    let kieRequestBody: any;
    
    if (isEditMode && hasImages) {
      // Nano Banana Edit (图片编辑，有图片)
      kieRequestBody = {
        model: "google/nano-banana-edit",
        callBackUrl: kieWebhookUrl,
        input: {
          prompt: userPrompt,
          output_format: "png",
          image_size: aspect_ratio || "1:1",
          image_urls: publicImageUrls,  // 必须提供图片
        }
      };
    } else {
      // Nano Banana (文案生成图片，或编辑模式无图片)
      kieRequestBody = {
        model: "google/nano-banana",
        callBackUrl: kieWebhookUrl,
        input: {
          prompt: userPrompt,
          output_format: "png",
          image_size: aspect_ratio || "1:1", // 直接使用原始格式，无需映射
        }
      };
    }

    console.log("Sending request to kie.ai:", JSON.stringify({ 
      ...kieRequestBody, 
      input: { 
        ...kieRequestBody.input, 
        image_urls: publicImageUrls ? publicImageUrls.map(() => "<url>") : undefined 
      } 
    }, null, 2));

    // 1. 立即扣除积分（防薅羊毛）
    if (user_uuid) {
      await decreaseCredits({
        user_uuid,
        trans_type: CreditsTransType.Generate,
        credits: CreditsAmount.GenerateCost,
      });
    }

    // 2. 调用 kie.ai 创建任务
    const response = await fetch("https://kieai.erweima.ai/api/v1/jobs/createTask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${kieApiKey}`,
      },
      body: JSON.stringify(kieRequestBody),
    });

    // 3. 如果失败，退还积分
    if (!response.ok) {
      const errorText = await response.text();
      console.error("kie.ai API error:", response.status, errorText);
      
      if (user_uuid) {
        await increaseCredits({
          user_uuid,
          trans_type: CreditsTransType.Refund,
          credits: CreditsAmount.GenerateCost,
          expired_at: getOneYearLaterTimestr(),
        });
      }
      
      throw new Error(`kie_api_error: ${response.status} ${errorText}`);
    }

    const kieResponse = await response.json();
    console.log("kie.ai response:", JSON.stringify(kieResponse, null, 2));

    // 获取 kie.ai 返回的真实 taskId
    const kieTaskId = kieResponse.data?.taskId;
    if (!kieTaskId) {
      console.error("No taskId in kie.ai response:", kieResponse);
      if (user_uuid) {
        await increaseCredits({
          user_uuid,
          trans_type: CreditsTransType.Refund,
          credits: CreditsAmount.GenerateCost,
          expired_at: getOneYearLaterTimestr(),
        });
      }
      throw new Error("kie_api_error: No taskId returned");
    }

    // 4. 保存任务记录
    if (user_uuid) {
      const imageGeneration = {
        uuid: generationId,
        user_uuid,
        original_image_url: imageUrl && imageUrl.startsWith("data:") ? undefined : imageUrl,
        generated_image_url: "", // 暂时为空，webhook 会更新
        theme: 'AI Generated',
        elements: elements || userPrompt,
        status: ImageGenerationStatus.Processing,
        credits_used: CreditsAmount.GenerateCost,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        kie_task_id: kieTaskId, // 使用 kie.ai 返回的真实 taskId
        provider: 'kie',
        model: kieModel,
      };

      await insertImageGeneration(imageGeneration);
    }

    // 5. 立即返回 task_id
    return NextResponse.json({
      success: true,
      task_id: kieTaskId,
      generation_id: generationId,
      status: 'processing',
    });

  } catch (error) {
    console.error("Error generating image:", error);
    
    return NextResponse.json(
      {
        success: false,
        error: "generation_failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
