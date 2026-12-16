import { NextRequest, NextResponse } from "next/server";
import { getUserUuid } from "@/services/user";
import { getUserCredits } from "@/services/credit";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const KIE_VISION_ENDPOINT =
  process.env.KIE_VISION_ENDPOINT?.trim() ||
  `${(process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "")}/gpt-5-2/v1/chat/completions`;
const GEMINI_VISION_MODEL =
  process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.5-flash";

function matchesMagicBytes(bytes: Uint8Array, type: string) {
  if (bytes.length < 12) return false;
  if (type === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (type === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (type === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

function buildSystemPrompt(detail: string, instrumental: boolean, language: string) {
  return [
    "Analyze the supplied image as inspiration for an original song.",
    "Return one concise plain-text music generation prompt under 380 characters.",
    "Describe genre, mood, tempo, instruments, atmosphere, and production texture.",
    instrumental
      ? "The track must be instrumental only with no vocals or lyrics."
      : `Include vocal tone and lyrical themes in ${language} inspired by the scene.`,
    detail ? `User creative direction: ${detail}` : "",
    "Never mention copyrighted songs, real artist names, or trademarks. Return only the prompt text with no quotes or markdown.",
  ]
    .filter(Boolean)
    .join(" ");
}

async function analyzeWithGemini(input: {
  apiKey: string;
  mimeType: string;
  base64: string;
  systemPrompt: string;
}): Promise<string | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_VISION_MODEL
  )}:generateContent?key=${encodeURIComponent(input.apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: input.systemPrompt },
            {
              inline_data: {
                mime_type: input.mimeType,
                data: input.base64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 260,
      },
    }),
    signal: AbortSignal.timeout(12_000),
  }).catch((err) => {
    console.warn("[image-to-music] Gemini vision fetch error:", err?.message || err);
    return null;
  });

  if (!response || !response.ok) {
    console.warn("[image-to-music] Gemini vision status:", response?.status ?? "network_error");
    return null;
  }

  const payload = await response.json().catch(() => null);
  const parts = payload?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts
        .map((p: any) => (typeof p?.text === "string" ? p.text : ""))
        .join(" ")
        .trim()
    : "";
  return text || null;
}

async function analyzeWithOpenAiCompatible(input: {
  endpoint: string;
  apiKey: string;
  model: string;
  isOpenRouter: boolean;
  dataUrl: string;
  systemPrompt: string;
}): Promise<string | null> {
  const response = await fetch(input.endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
      ...(input.isOpenRouter
        ? {
            "HTTP-Referer":
              process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art",
            "X-Title": "Producer AI",
          }
        : {}),
    },
    body: JSON.stringify({
      model: input.model,
      max_tokens: 260,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: input.systemPrompt },
            { type: "image_url", image_url: { url: input.dataUrl } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(12_000),
  }).catch((err) => {
    console.warn("[image-to-music] OpenAI-compatible vision fetch error:", err?.message || err);
    return null;
  });

  if (!response || !response.ok) {
    console.warn("[image-to-music] OpenAI-compatible vision status:", response?.status ?? "network_error");
    return null;
  }

  const payload = await response.json().catch(() => null);
  const rawText = payload?.choices?.[0]?.message?.content?.trim() || "";
  const text = rawText.replace(/^<escape>|<\/escape>$/gi, "").trim();
  return text || null;
}

export async function POST(req: NextRequest) {
  try {
    const userUuid = await getUserUuid();
    if (!userUuid) {
      return NextResponse.json(
        { success: false, error: "sign_in_required" },
        { status: 401 }
      );
    }

    const userCredits = await getUserCredits(userUuid);
    const vpnRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits?.is_recharged),
    });
    if (vpnRejection) return vpnRejection;

    const formData = await req.formData();
    const image = formData.get("image");
    if (!(image instanceof File)) {
      return NextResponse.json(
        { success: false, error: "image_required" },
        { status: 400 }
      );
    }
    if (!ALLOWED_TYPES.has(image.type)) {
      return NextResponse.json(
        { success: false, error: "invalid_image_format" },
        { status: 415 }
      );
    }
    if (image.size <= 0 || image.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { success: false, error: "image_too_large" },
        { status: 413 }
      );
    }

    const detail = String(formData.get("detail") || "").trim();
    if (detail.length > 500) {
      return NextResponse.json(
        { success: false, error: "detail_too_long" },
        { status: 400 }
      );
    }
    const instrumental = String(formData.get("instrumental") || "") === "true";
    const language = String(formData.get("language") || "English").slice(0, 40);

    const bytes = new Uint8Array(await image.arrayBuffer());
    if (!matchesMagicBytes(bytes, image.type)) {
      return NextResponse.json(
        { success: false, error: "invalid_image_format" },
        { status: 415 }
      );
    }

    const base64 = Buffer.from(bytes).toString("base64");
    const dataUrl = `data:${image.type};base64,${base64}`;
    const systemPrompt = buildSystemPrompt(detail, instrumental, language);

    const kieKey = process.env.KIE_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    // If vision providers are unavailable or time out, fall through to deterministic direction fallback.

    let prompt: string | null = null;

    if (kieKey) {
      prompt = await analyzeWithOpenAiCompatible({
        endpoint: KIE_VISION_ENDPOINT,
        apiKey: kieKey,
        model: "gpt-5.2",
        isOpenRouter: false,
        dataUrl,
        systemPrompt,
      });
    }

    if (!prompt && geminiKey) {
      prompt = await analyzeWithGemini({
        apiKey: geminiKey,
        mimeType: image.type,
        base64,
        systemPrompt,
      });
    }

    if (!prompt && (openRouterKey || openAiKey)) {
      const isOpenRouter = Boolean(openRouterKey);
      prompt = await analyzeWithOpenAiCompatible({
        endpoint: isOpenRouter
          ? "https://openrouter.ai/api/v1/chat/completions"
          : "https://api.openai.com/v1/chat/completions",
        apiKey: (openRouterKey || openAiKey)!,
        model:
          process.env.IMAGE_ANALYSIS_MODEL?.trim() ||
          (isOpenRouter ? "openai/gpt-4o-mini" : "gpt-4o-mini"),
        isOpenRouter,
        dataUrl,
        systemPrompt,
      });
    }

    if (!prompt) {
      prompt = instrumental
        ? `Cinematic acoustic and electronic instrumental inspired by ${detail || "atmospheric visual lighting and color"}, warm felt piano, lush synth pads, expressive strings, 96 BPM, instrumental only`
        : `Evocative indie-cinematic song in ${language} inspired by ${detail || "atmospheric visual mood and scenery"}, warm acoustic guitar, expressive vocal harmonies, steady 100 BPM studio groove`;
    }

    const cleanedPrompt = prompt.replace(/^["'`]+|["'`]+$/g, "").trim().slice(0, 480);
    return NextResponse.json({
      success: true,
      data: { prompt: cleanedPrompt },
    });
  } catch (error) {
    console.error("[image-to-music] analyze failed:", error);
    return NextResponse.json(
      { success: false, error: "image_analysis_failed" },
      { status: 500 }
    );
  }
}
