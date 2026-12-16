import { NextRequest, NextResponse } from "next/server";
import { findImageGenerationByUuid, updateImageGeneration, ImageGenerationStatus } from "@/models/image-generation";
import { getUuid } from "@/lib/hash";
import { copyUrlToMediaStorage, waitUntilMediaWork } from "@/lib/r2-media-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";


export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const generationId = searchParams.get("generation_id");

    if (!generationId) {
      return NextResponse.json(
        { success: false, error: "missing_generation_id" },
        { status: 400 }
      );
    }

    const record = await findImageGenerationByUuid(generationId);
    
    if (!record) {
      return NextResponse.json(
        { success: false, error: "record_not_found" },
        { status: 404 }
      );
    }

    // 如果任务还在处理中，查询KIE API获取最新状态
    if (record.status === ImageGenerationStatus.Processing && record.kie_task_id) {
      console.log(`🔍 查询KIE API状态 - 任务ID: ${record.kie_task_id}, 模型: ${record.model}`);
      try {
        const kieApiKey = process.env.KIE_API_KEY;
        if (kieApiKey) {
          const response = await fetchWithTimeout(`https://kieai.erweima.ai/api/v1/jobs/recordInfo?taskId=${record.kie_task_id}`, {
            headers: {
              "Authorization": `Bearer ${kieApiKey}`,
            },
            timeout: 10000,
          });

          const kieData = await response.json();

          if (kieData.code === 200 && kieData.data) {
            const { state, resultJson, failMsg } = kieData.data;
            
            console.log(`KIE API查询结果 - 任务ID: ${record.kie_task_id}, 状态: ${state}`);
            
            if (state === "success") {
              console.log("🎉 任务处理成功，开始处理结果...");
              
              // 处理成功结果
              const result = JSON.parse(resultJson);
              const resultUrls = result.resultUrls;
              
              console.log("📸 获取到结果URLs:", resultUrls);
              
              if (resultUrls && resultUrls.length > 0) {
                const originalUrl = resultUrls[0];
                console.log("🔗 原始图片URL:", originalUrl);
                
                // 先用原始 URL 完成任务，避免用户等待 R2 转存。
                console.log("💾 使用原始图片URL完成任务，R2转存后台执行...");
                await updateImageGeneration(record.uuid, {
                  status: ImageGenerationStatus.Completed,
                  generated_image_url: originalUrl,
                  kie_original_url: originalUrl,
                  r2_url: originalUrl,
                });
                console.log("✅ 数据库更新完成");

                const imageKey = `generated-images/${record.user_uuid}/${getUuid()}.png`;
                await waitUntilMediaWork(
                  copyUrlToMediaStorage({
                    sourceUrl: originalUrl,
                    key: imageKey,
                    fallbackContentType: "image/png",
                    timeout: 30000,
                  })
                    .then(async (uploadResult) => {
                      await updateImageGeneration(record.uuid, {
                        generated_image_url: uploadResult.url,
                        r2_url: uploadResult.url,
                        kie_original_url: originalUrl,
                      });
                      console.log("✅ R2后台转存完成:", uploadResult.url);
                    })
                    .catch((error) => {
                      console.error("❌ R2后台转存失败，保留原始URL:", error);
                    })
                );

                // 返回更新后的记录
                const updatedRecord = await findImageGenerationByUuid(generationId);
                if (!updatedRecord) {
                  return NextResponse.json(
                    { success: false, error: "Record not found after update" },
                    { status: 404 }
                  );
                }
                return NextResponse.json({
                  success: true,
                  data: {
                    generation_id: updatedRecord.uuid,
                    task_id: updatedRecord.kie_task_id,
                    status: updatedRecord.status,
                    generated_image_url: updatedRecord.generated_image_url,
                    error_message: updatedRecord.error_message,
                    created_at: updatedRecord.created_at,
                    updated_at: updatedRecord.updated_at,
                    cost_time: updatedRecord.cost_time,
                    provider: updatedRecord.provider,
                    model: updatedRecord.model,
                  },
                });
              }
            } else if (state === "failed") {
              console.log("❌ 任务处理失败:", failMsg);
              // 处理失败结果
              await updateImageGeneration(record.uuid, {
                status: ImageGenerationStatus.Failed,
                error_message: failMsg || "Generation failed",
              });
              console.log("💾 数据库已更新为失败状态");

              // 返回更新后的记录
              const updatedRecord = await findImageGenerationByUuid(generationId);
              if (!updatedRecord) {
                return NextResponse.json(
                  { success: false, error: "Record not found after update" },
                  { status: 404 }
                );
              }
              return NextResponse.json({
                success: true,
                data: {
                  generation_id: updatedRecord.uuid,
                  task_id: updatedRecord.kie_task_id,
                  status: updatedRecord.status,
                  generated_image_url: updatedRecord.generated_image_url,
                  error_message: updatedRecord.error_message,
                  created_at: updatedRecord.created_at,
                  updated_at: updatedRecord.updated_at,
                  cost_time: updatedRecord.cost_time,
                  provider: updatedRecord.provider,
                  model: updatedRecord.model,
                },
              });
            }
          }
        }
      } catch (error) {
        console.error("Error querying KIE API:", error);
        // 继续返回数据库中的状态
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        generation_id: record.uuid,
        task_id: record.kie_task_id,
        status: record.status,
        generated_image_url: record.generated_image_url,
        error_message: record.error_message,
        created_at: record.created_at,
        updated_at: record.updated_at,
        cost_time: record.cost_time,
        provider: record.provider,
        model: record.model,
      },
    });

  } catch (error) {
    console.error("Task status query error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "query_failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
