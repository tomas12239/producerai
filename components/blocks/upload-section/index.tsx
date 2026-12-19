"use client";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
// import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Upload, Image as ImageIcon, Sparkles, Loader2, Lightbulb, X } from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useRef, useState } from "react";
import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { toast } from "sonner";
import downloadPhoto from "@/utils/downloadPhoto";
import { useTranslations } from "next-intl";
// import { useRouter } from "@/i18n/routing";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useAppContext } from "@/contexts/app";
import { getInsufficientCreditsDelayMsForUser, hasInsufficientCredits, runInsufficientCreditsFakeLoading } from "@/lib/insufficient-credits-flow";

export default function UploadSection() {
  const t = useTranslations();
  // const router = useRouter();
  const { ref, isVisible } = useScrollAnimation();
  const { openSignModal, openPricingModal, user } = useAppContext();
  const { data: session } = useSession();
  const REQUIRED_IMAGE_CREDITS = 10;
  const [activeTab, setActiveTab] = useState<string>("edit"); // edit | t2i
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedStyle, setSelectedStyle] = useState<string>("");
  const [specialElements, setSpecialElements] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generationProgress, setGenerationProgress] = useState<string>("");
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const progressTimersRef = useRef<number[]>([]);
  const isGeneratingRef = useRef<boolean>(false);
  
  // 新增状态
  const [prompt, setPrompt] = useState<string>("");
  const [uploadedImagePreviews, setUploadedImagePreviews] = useState<string[]>([]);
  const [aspectRatio, setAspectRatio] = useState<string>("9:16");

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        toast.error(<span>{t("upload.file_type_error")}</span>);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(<span>{t("upload.file_size_error")}</span>);
        continue;
      }
      if (selectedFiles.length >= 5) {
        toast.error(<span>{t("upload.max_images")}</span>);
        break;
      }
      setSelectedFiles((prev) => [...prev, file]);
      const reader = new FileReader();
      reader.onload = (e) => {
        const url = e.target?.result as string;
        setUploadedImagePreviews((prev) => [...prev, url]);
      };
      reader.readAsDataURL(file);
      toast.success(<span>{t("upload.upload_success")}</span>);
    }
  };

  const handleRemoveUploadedImage = (index: number) => {
    const nextFiles = selectedFiles.filter((_, i) => i !== index);
    const nextPreviews = uploadedImagePreviews.filter((_, i) => i !== index);
    setSelectedFiles(nextFiles);
    setUploadedImagePreviews(nextPreviews);
    // 清除input的值
    const fileInput = document.getElementById('image-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add('border-teal-400', 'bg-teal-50');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('border-teal-400', 'bg-teal-50');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('border-teal-400', 'bg-teal-50');
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          toast.error(<span>{t("upload.file_type_error")}</span>);
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast.error(<span>{t("upload.file_size_error")}</span>);
          continue;
        }
        if (selectedFiles.length >= 5) {
          toast.error(<span>{t("upload.max_images")}</span>);
          break;
        }
        setSelectedFiles((prev) => [...prev, file]);
        const reader = new FileReader();
        reader.onload = (ev) => {
          const url = ev.target?.result as string;
          setUploadedImagePreviews((prev) => [...prev, url]);
        };
        reader.readAsDataURL(file);
        toast.success(<span>{t("upload.upload_success")}</span>);
      }
    }
  };

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const startInsufficientCreditsFlow = () => {
    setIsGenerating(true);
    isGeneratingRef.current = true;
    setGeneratedImage(null);
    runInsufficientCreditsFakeLoading({
      setProgressPercent,
      setGenerationProgress,
      durationMs: getInsufficientCreditsDelayMsForUser(user),
      onComplete: () => {
        const openUpgradeFromToast = () =>
          openPricingModal("image_generator_insufficient_credits_toast", {
            reason: "insufficient_credits",
            tool: "image_generator",
          });
        toast.error(
          <button
            type="button"
            onClick={openUpgradeFromToast}
            className="text-left underline-offset-2 hover:underline"
          >
            <span>{t("upload.paywall_title")}</span>
          </button>,
          {
            action: {
              label: "Upgrade",
              onClick: openUpgradeFromToast,
            },
          },
        );
        openPricingModal("image_generator_insufficient_credits", {
          reason: "insufficient_credits",
          tool: "image_generator",
        });
        setIsGenerating(false);
        isGeneratingRef.current = false;
        setProgressPercent(0);
        setGenerationProgress("");
      },
    });
  };

  const handleGenerateDesign = async () => {
    // 检查用户是否已登录
    if (!session?.user) {
      openSignModal("image_generator_auth_gate");
      toast.error(<span>{t("upload.login_required")}</span>);
      return;
    }

    if (!prompt.trim()) {
      toast.error(<span>{t("upload.enter_prompt_error")}</span>);
      return;
    }
    if (hasInsufficientCredits(user, REQUIRED_IMAGE_CREDITS)) {
      startInsufficientCreditsFlow();
      return;
    }

    setIsGenerating(true);
    isGeneratingRef.current = true;
    setProgressPercent(0);
    setGenerationProgress(t("upload.progress_start"));
    
    try {
      // 构建请求数据
      // 智能模式判断逻辑：
      // 1. Text-to-Image Mode tab → 使用 nano-banana 接口（文案生成图片）
      // 2. Edit Images with Chat tab → 智能判断：
      //    - 有图片 + 有提示词 → 使用 nano-banana-edit 接口（图片编辑）
      //    - 无图片 + 有提示词 → 使用 nano-banana 接口（文案生成图片）
      const mode = activeTab === "t2i" ? "t2i" : (selectedFiles.length > 0 ? "edit" : "t2i");

      const requestData: any = {
        prompt: prompt,
        style: selectedStyle,
        elements: specialElements,
        mode: mode,  // ✅ 动态决定模式
        aspect_ratio: aspectRatio,
      };

      // 如果有上传图片，则添加到请求数据中
      if (selectedFiles.length > 0) {
        const images: string[] = [];
        for (const f of selectedFiles) {
          const dataUrl = await convertFileToBase64(f);
          images.push(dataUrl);
        }
        requestData.imageUrls = images;
      }

      // 设置初始进度提示
      setProgressPercent(5);
      setGenerationProgress(t("upload.progress_creating"));

      // Call the generation API with delay
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (result.success) {
        // 异步任务：开始轮询状态
        if (result.generation_id) {
          pollTaskStatus(result.generation_id);
        }
      } else {
        // 处理API错误代码，使用多语言翻译与引导
        const errorKey = result.error || "generation_failed";
        if (errorKey === "insufficient_credits") {
          startInsufficientCreditsFlow();
          return;
        } else {
          const errorMessage = t(`upload.api_errors.${errorKey}`) || t("upload.generation_failed");
          toast.error(<span>{errorMessage}</span>);
        }
      }
    } catch (error) {
      console.error("Error generating image:", error);
      toast.error(<span>{t("upload.generation_failed_retry")}</span>);
      setIsGenerating(false);
      isGeneratingRef.current = false;
      setProgressPercent(0);
      setGenerationProgress("");
    }
  };

  // 新增轮询函数
  const pollTaskStatus = async (generationId: string) => {
    const maxAttempts = 300; // 最多轮询300次（10分钟）
    let attempts = 0;

    const poll = async () => {
      attempts++;
      
      // 设置进度（基于尝试次数）
      const baseProgress = 5;
      const maxProgress = 85;
      const progress = Math.min(
        baseProgress + (attempts / maxAttempts) * (maxProgress - baseProgress), 
        maxProgress
      );
      setProgressPercent(progress);
      
      // 根据不同阶段显示不同的进度信息
      if (attempts < 10) {
        setGenerationProgress(t("upload.progress_start"));
      } else if (attempts < 30) {
        setGenerationProgress(t("upload.progress_analyzing"));
      } else if (attempts < 60) {
        setGenerationProgress(t("upload.progress_creating"));
      } else if (attempts < 120) {
        setGenerationProgress(t("upload.progress_almost"));
      } else {
        setGenerationProgress(t("upload.generating_magic"));
      }

      try {
        // 添加超时控制，避免单个请求耗时过长
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时
        
        const response = await fetch(`/api/task-status?generation_id=${generationId}`, {
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        
        const data = await response.json();

        if (data.success && data.data) {
          const { status, generated_image_url, error_message } = data.data;

          if (status === 'completed') {
            setProgressPercent(100);
            setGenerationProgress(t("upload.progress_complete"));
            setTimeout(() => {
              setGeneratedImage(generated_image_url);
              toast.success(<span>{t("upload.generation_success")}</span>);
              setIsGenerating(false);
              isGeneratingRef.current = false;
            }, 500);
            return;
          }

          if (status === 'failed') {
            toast.error(<span>{error_message || t("upload.generation_failed")}</span>);
            setIsGenerating(false);
            isGeneratingRef.current = false;
            setProgressPercent(0);
            setGenerationProgress("");
            return;
          }
        }

        // 继续轮询
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000); // 2秒后再次查询
        } else {
          toast.error(<span>{t("upload.generation_timeout")}</span>);
          setIsGenerating(false);
          isGeneratingRef.current = false;
          setProgressPercent(0);
          setGenerationProgress("");
        }
      } catch (error) {
        console.error("轮询失败:", error);
        
        // 如果是超时错误，继续轮询
        if (error instanceof Error && error.name === 'AbortError') {
          console.log("请求超时，继续轮询...");
          if (attempts < maxAttempts) {
            setTimeout(poll, 2000);
          } else {
            toast.error(<span>{t("upload.generation_timeout")}</span>);
            setIsGenerating(false);
            isGeneratingRef.current = false;
            setProgressPercent(0);
            setGenerationProgress("");
          }
          return;
        }
        
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          toast.error(<span>{t("upload.generation_timeout")}</span>);
          setIsGenerating(false);
          isGeneratingRef.current = false;
          setProgressPercent(0);
          setGenerationProgress("");
        }
      }
    };

    // 确保轮询前状态正确
    setIsGenerating(true);
    isGeneratingRef.current = true;
    setProgressPercent(0);
    setGenerationProgress(t("upload.progress_start"));
    
    poll();
  };

  const handleDownload = async () => {
    if (!generatedImage) return;
    
    try {
      await downloadPhoto(generatedImage, `ai-generated-${Date.now()}.png`);
      toast.success(<span>{t("upload.download_success")}</span>);
    } catch (error) {
      console.error("Error downloading image:", error);
      toast.error(<span>{t("upload.download_failed")}</span>);
    }
  };

  const gardenStyles = [
    "Japanese Zen",
    "English Cottage", 
    "Modern Minimalist",
    "Mediterranean",
    "Tropical Paradise",
    "Desert Oasis",
    "Prairie Wildflower",
    "French Formal",
    "Rustic Country",
    "Contemporary Urban"
  ];



  return (
    <section 
      ref={ref}
      id="upload-section"
      className={`relative overflow-hidden bg-[radial-gradient(circle_at_20%_0%,rgba(20,184,166,0.16),transparent_30%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,1))] px-0 py-4 transition-all duration-1000 md:py-6 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'
      }`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-500/30 to-transparent" />
      <div className="pointer-events-none absolute inset-x-4 bottom-3 top-3 rounded-[1.75rem] border border-slate-200/70 bg-white/40 shadow-[0_24px_80px_rgba(15,23,42,0.06)]" />

      <div className="container relative z-10 mx-auto px-3 sm:px-5 lg:px-8">
        <div className="mx-auto max-w-6xl">
          {/* Tabs */}
          <div className="mb-3 flex justify-center md:mb-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mx-auto grid h-12 w-full max-w-[360px] grid-cols-2 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white/90 p-1.5 shadow-sm backdrop-blur-xl sm:w-auto sm:max-w-none">
                <TabsTrigger value="edit" className="h-9 rounded-xl px-4 text-xs font-bold text-slate-600 data-[state=active]:bg-slate-950 data-[state=active]:text-white data-[state=active]:shadow-sm sm:text-sm">
                  <span>{t("upload.tab_edit")}</span>
                </TabsTrigger>
                <TabsTrigger value="t2i" className="h-9 rounded-xl px-4 text-xs font-bold text-slate-600 data-[state=active]:bg-slate-950 data-[state=active]:text-white data-[state=active]:shadow-sm sm:text-sm">
                  <span>{t("upload.tab_t2i")}</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {/* 大卡片容器 */}
          <Card className="overflow-hidden rounded-[1.5rem] border border-slate-200/90 bg-white/95 p-0 shadow-[0_30px_90px_rgba(15,23,42,0.12)] backdrop-blur-xl md:rounded-[2rem]">
            {activeTab === "edit" ? (
            <div className="grid items-stretch lg:grid-cols-[1.06fr,0.94fr]">
              
              {/* Left Side - AI Image Generation Controls */}
              <div className="space-y-5 border-b border-slate-200/80 p-5 sm:p-6 md:p-8 lg:border-b-0 lg:border-r">
            <div className="space-y-2">
              <div className="inline-flex h-8 items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-700">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t("upload.generate_with_ai_editor")}</span>
              </div>
              <h2 className="text-2xl font-black leading-tight tracking-tight text-slate-950 sm:text-3xl md:text-4xl">
                <span>{t("upload.title")}</span>
              </h2>
              <p className="max-w-xl text-sm font-medium leading-6 text-slate-600 sm:text-base">
                <span>{t("upload.description")}</span>
              </p>
            </div>
            
            {/* 上传图片区域 */}
            <div className="space-y-4">
              <label className="mb-2 block text-sm font-bold text-slate-900">
                <span>{t("upload.upload_image_label")}</span>
              </label>
              {uploadedImagePreviews.length === 0 ? (
                <div 
                  className="group cursor-pointer rounded-2xl border border-dashed border-slate-300 bg-slate-50/90 p-6 text-center transition-all hover:-translate-y-0.5 hover:border-teal-400 hover:bg-teal-50/60 hover:shadow-[0_18px_45px_rgba(20,184,166,0.12)]"
                  onClick={() => document.getElementById('image-upload')?.click()}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-teal-600 shadow-sm ring-1 ring-slate-200 transition-transform group-hover:scale-105">
                    <Upload className="h-6 w-6" />
                  </div>
                  <p className="mb-1 text-sm font-bold text-slate-900"><span>{t("upload.upload_image_click_text")}</span></p>
                  <p className="text-xs font-medium text-slate-500"><span>{t("upload.upload_image_formats")}</span></p>
                  <input
                    type="file"
                    id="image-upload"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {uploadedImagePreviews.map((url, idx) => (
                      <div key={idx} className="group relative h-32 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                        <Image src={url} alt={t("upload.upload_image_alt")} fill className="object-cover" />
                        <button
                          onClick={() => handleRemoveUploadedImage(idx)}
                          className="absolute right-2 top-2 rounded-full bg-slate-950/80 p-1 text-white shadow-lg backdrop-blur transition-colors hover:bg-red-500"
                          title={t("upload.remove_image")}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {uploadedImagePreviews.length < 5 && (
                      <div
                        className="flex h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-4 text-center transition-all hover:border-teal-400 hover:bg-teal-50/70"
                        onClick={() => document.getElementById('image-upload')?.click()}
                      >
                        <Upload className="mb-2 h-6 w-6 text-teal-600" />
                        <p className="text-xs font-semibold text-slate-500"><span>{t("upload.add_image_progress", { count: uploadedImagePreviews.length })}</span></p>
                      </div>
                    )}
                  </div>
                  {/* Hidden file input (always available when previews exist) */}
                  <input
                    type="file"
                    id="image-upload"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              )}
            </div>

            {/* 提示词输入区域 */}
            <div className="space-y-4">
              <label className="block text-sm font-semibold text-foreground mb-2">
                <span>{t("upload.prompt_label")}</span>
              </label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={t("upload.prompt_placeholder")}
                className="min-h-[126px] resize-none rounded-2xl border border-slate-200 bg-white/90 text-slate-900 shadow-inner shadow-slate-950/5 placeholder:text-slate-400 focus-visible:ring-teal-500"
                maxLength={500}
              />
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>{prompt.length}/500</span>
              </div>
              {/* Aspect Ratio Selector */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-foreground">
                  <span>{t("upload.aspect_ratio_label")}</span>
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {["9:16","16:9","1:1","3:4","4:3"].map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setAspectRatio(ar)}
                      className={`h-10 rounded-xl border text-sm font-bold transition-all ${
                        aspectRatio === ar
                          ? "border-slate-950 bg-slate-950 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-teal-400 hover:text-slate-950"
                      }`}
                    >
                      <span>{t(`upload.aspect_ratio.${ar.replace(":","_")}`)}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            



            {/* 生成按钮 */}
            <Button 
              onClick={handleGenerateDesign}
              className="h-12 w-full rounded-2xl border-0 bg-slate-950 font-black text-white shadow-[0_18px_45px_rgba(15,23,42,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600 hover:shadow-[0_22px_52px_rgba(13,148,136,0.24)] disabled:opacity-50"
              disabled={!prompt.trim() || isGenerating}  // ✅ 只要求有prompt即可
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  <span>{generationProgress || t("upload.generating_text")}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  <span>{t("upload.generate_with_gempix")}</span>
                  <span className="ml-1 opacity-90">({t("upload.credits_per_gen", { count: 10 })})</span>
                </>
              )}
            </Button>

            {/* 生成进度条 */}
            {isGenerating && (
              <div className="mt-4 space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div 
                    className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-1000"
                    style={{ width: `${progressPercent}%` }}
                  ></div>
                </div>
                <p className="text-center text-sm font-medium text-slate-500">
                  <span>{generationProgress || t("upload.progress_creating")}</span>
                </p>
              </div>
            )}

            {/* 提示技巧 */}
            <div className="space-y-3 rounded-2xl border border-teal-200/80 bg-teal-50/70 p-4">
              <div className="flex items-center space-x-2">
                <Lightbulb className="h-4 w-4 text-teal-700" />
                <span className="text-sm font-bold text-slate-900">{t("upload.tips_title")}</span>
              </div>
              <ul className="ml-6 space-y-1 text-sm font-medium text-slate-600">
                <li><span>• {t("upload.tips_specific")}</span></li>
                <li><span>• {t("upload.tips_composition")}</span></li>
                <li><span>• {t("upload.tips_art_styles")}</span></li>
                <li><span>• {t("upload.tips_quality")}</span></li>
              </ul>
            </div>
          </div>
          
          {/* Right Side - Generated Image Display */}
          <div className="relative min-h-[440px] bg-slate-950 p-5 text-white sm:p-6 md:p-8">
            {generatedImage ? (
              /* Generated Image Display */
              <div className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                  <h3 className="mb-2 text-lg font-bold text-white"><span>{t("upload.generated_image_title")}</span></h3>
                  <p className="mb-3 text-sm font-medium text-white/70"><span>{prompt}</span></p>
                  <div className="mb-4 text-xs text-white/50">
                    <span>{new Date().toLocaleDateString()} • auto</span>
                  </div>
                </div>
                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl">
                  <img 
                    src={generatedImage} 
                    alt="AI Generated Image"
                    className="h-auto w-full"
                  />
                </div>
                <Button
                  onClick={handleDownload}
                  className="h-12 w-full rounded-2xl bg-white font-black text-slate-950 shadow-lg transition-all hover:bg-teal-200"
                >
                  <ImageIcon className="w-4 h-4 mr-2" />
                  <span>{t("upload.download")}</span>
                </Button>
              </div>
            ) : (
              /* Placeholder Display with Sample Carousel */
              <div className="flex h-full min-h-[440px] flex-col space-y-4">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-teal-300"><span>{t("upload.sample_title")}</span></h3>
                  <p className="mt-2 text-sm font-medium leading-6 text-white/60"><span>{t("upload.sample_desc")}</span></p>
                </div>
                <div className="relative flex-1">
                  <Carousel className="w-full">
                    <CarouselContent>
                      {[
                        "/imgs/showcases/1.webp",
                        "/imgs/showcases/2.webp",
                      ].map((src, idx) => (
                        <CarouselItem key={idx}>
                          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] border border-white/10 bg-white/5 shadow-2xl">
                            <Image src={src} alt={`Sample ${idx + 1}`} width={1200} height={800} className="h-full w-full object-cover" />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-4">
                              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70"><span>{idx === 0 ? "Reference" : "Variation"}</span></p>
                            </div>
                          </div>
                        </CarouselItem>
                      ))}
                    </CarouselContent>
                    <CarouselPrevious className="-left-3 border-white/10 bg-white/20 text-white backdrop-blur hover:bg-white hover:text-slate-950" />
                    <CarouselNext className="-right-3 border-white/10 bg-white/20 text-white backdrop-blur hover:bg-white hover:text-slate-950" />
                  </Carousel>
                  <p className="mt-3 text-center text-xs font-medium text-white/50"><span>{t("upload.sample_tip")}</span></p>
                </div>
              </div>
            )}

            {/* Overlay loading while generating */}
            {isGenerating && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-none border border-white/10 bg-slate-950/80 p-6 backdrop-blur-sm">
                <div className="relative mb-4">
                  <div className="h-14 w-14 rounded-full border-2 border-white/20"></div>
                  <Loader2 className="absolute inset-0 m-auto h-10 w-10 animate-spin text-teal-300" />
                </div>
                <h4 className="mb-1 text-base font-bold text-white"><span>{t("upload.preview_processing_title")}</span></h4>
                <p className="mb-4 max-w-sm text-center text-sm font-medium text-white/60">
                  <span>{generationProgress || t("upload.preview_processing_desc")}</span>
                </p>
                <div className="w-full max-w-sm">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                    <div 
                      className="h-2 rounded-full bg-gradient-to-r from-teal-300 via-emerald-300 to-white transition-all duration-1000"
                      style={{ width: `${progressPercent}%` }}
                    ></div>
                  </div>
                  <p className="mt-2 text-center text-xs text-white/50"><span>{t("upload.preview_processing_tip")}</span></p>
                </div>
              </div>
            )}
              </div>
            </div>
            ) : (
            <div className="grid items-stretch lg:grid-cols-[1.06fr,0.94fr]">
              {/* Left - Prompt Only for T2I */}
              <div className="space-y-5 border-b border-slate-200/80 p-5 sm:p-6 md:p-8 lg:border-b-0 lg:border-r">
                <div className="space-y-2">
                  <div className="inline-flex h-8 items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{t("upload.tab_t2i")}</span>
                  </div>
                  <h2 className="text-2xl font-black leading-tight tracking-tight text-slate-950 sm:text-3xl md:text-4xl">
                    <span>{t("upload.title")}</span>
                  </h2>
                  <p className="max-w-xl text-sm font-medium leading-6 text-slate-600 sm:text-base">
                    <span>{t("upload.description")}</span>
                  </p>
                </div>
                <div className="space-y-4">
                  <label className="mb-2 block text-sm font-bold text-slate-900">
                    <span>{t("upload.prompt_label")}</span>
                  </label>
                  <Textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={t("upload.prompt_placeholder")}
                    className="min-h-[180px] resize-none rounded-2xl border border-slate-200 bg-white/90 text-slate-900 shadow-inner shadow-slate-950/5 placeholder:text-slate-400 focus-visible:ring-teal-500"
                    maxLength={500}
                  />
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>{prompt.length}/500</span>
                  </div>
                  {/* Aspect Ratio Selector for T2I */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-foreground">
                      <span>{t("upload.aspect_ratio_label")}</span>
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {["9:16","16:9","1:1","3:4","4:3"].map((ar) => (
                        <button
                          key={ar}
                          type="button"
                          onClick={() => setAspectRatio(ar)}
                        className={`h-10 rounded-xl border text-sm font-bold transition-all ${
                          aspectRatio === ar
                            ? "border-slate-950 bg-slate-950 text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-600 hover:border-teal-400 hover:text-slate-950"
                        }`}
                        >
                          <span>{t(`upload.aspect_ratio.${ar.replace(":","_")}`)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <Button 
                  onClick={handleGenerateDesign}
                  className="h-12 w-full rounded-2xl border-0 bg-slate-950 font-black text-white shadow-[0_18px_45px_rgba(15,23,42,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600 hover:shadow-[0_22px_52px_rgba(13,148,136,0.24)] disabled:opacity-50"
                  disabled={!prompt.trim() || isGenerating}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  <span>{t("upload.tab_t2i")}</span>
                </Button>
                {/* 生成进度条（T2I） */}
                {isGenerating && (
                  <div className="mt-4 space-y-2">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div 
                        className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-1000"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                    <p className="text-center text-sm font-medium text-slate-500">
                      <span>{generationProgress || t("upload.progress_creating")}</span>
                    </p>
                  </div>
                )}
              </div>
              {/* Right - Placeholder Preview */}
              <div className="relative min-h-[440px] bg-slate-950 p-5 text-white sm:p-6 md:p-8">
                {generatedImage ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                      <h3 className="mb-2 text-lg font-bold text-white"><span>{t("upload.generated_image_title")}</span></h3>
                      <p className="mb-3 text-sm font-medium text-white/70"><span>{prompt}</span></p>
                      <div className="mb-4 text-xs text-white/50"><span>{new Date().toLocaleDateString()} • auto</span></div>
                    </div>
                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl">
                      <img src={generatedImage} alt="AI Generated Image" className="h-auto w-full" />
                    </div>
                    <Button onClick={handleDownload} className="h-12 w-full rounded-2xl bg-white font-black text-slate-950 shadow-lg transition-all hover:bg-teal-200">
                      <ImageIcon className="w-4 h-4 mr-2" />
                      <span>{t("upload.download")}</span>
                    </Button>
                  </div>
                ) : (
                  <div className="flex h-full min-h-[440px] flex-col space-y-4">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-teal-300"><span>{t("upload.sample_title")}</span></h3>
                      <p className="mt-2 text-sm font-medium leading-6 text-white/60"><span>{t("upload.sample_desc")}</span></p>
                    </div>
                    <div className="relative flex-1">
                      <Carousel className="w-full">
                        <CarouselContent>
                          {[
                            "/imgs/showcases/2.webp",
                            "/imgs/showcases/3.webp",
                          ].map((src, idx) => (
                            <CarouselItem key={idx}>
                              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] border border-white/10 bg-white/5 shadow-2xl">
                                <Image src={src} alt={`Sample ${idx + 1}`} width={1200} height={800} className="h-full w-full object-cover" />
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-4">
                                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70"><span>{idx === 0 ? "Prompt" : "Output"}</span></p>
                                </div>
                              </div>
                            </CarouselItem>
                          ))}
                        </CarouselContent>
                        <CarouselPrevious className="-left-3 border-white/10 bg-white/20 text-white backdrop-blur hover:bg-white hover:text-slate-950" />
                        <CarouselNext className="-right-3 border-white/10 bg-white/20 text-white backdrop-blur hover:bg-white hover:text-slate-950" />
                      </Carousel>
                      <p className="mt-3 text-center text-xs font-medium text-white/50"><span>{t("upload.sample_tip")}</span></p>
                    </div>
                  </div>
                )}
                {/* Overlay loading while generating (T2I) */}
                {isGenerating && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center border border-white/10 bg-slate-950/80 p-6 backdrop-blur-sm">
                    <div className="relative mb-4">
                      <div className="h-14 w-14 rounded-full border-2 border-white/20"></div>
                      <Loader2 className="absolute inset-0 m-auto h-10 w-10 animate-spin text-teal-300" />
                    </div>
                    <h4 className="mb-1 text-base font-bold text-white"><span>{t("upload.preview_processing_title")}</span></h4>
                    <p className="mb-4 max-w-sm text-center text-sm font-medium text-white/60"><span>{generationProgress || t("upload.preview_processing_desc")}</span></p>
                    <div className="w-full max-w-sm">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                        <div 
                          className="h-2 rounded-full bg-gradient-to-r from-teal-300 via-emerald-300 to-white transition-all duration-1000"
                          style={{ width: `${progressPercent}%` }}
                        ></div>
                      </div>
                      <p className="mt-2 text-center text-xs text-white/50"><span>{t("upload.preview_processing_tip")}</span></p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
}
