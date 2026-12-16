import { NextRequest, NextResponse } from 'next/server';
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";

export async function POST(request: NextRequest) {
  request.signal.addEventListener('abort', () => {
    console.log('Client disconnected from download-image');
  });
  try {
    const { imageUrl } = await request.json();

    if (!imageUrl) {
      return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
    }

    // 获取图片（流式传输，不加载到内存）
    const response = await fetchWithTimeout(imageUrl, { timeout: 15000 });
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    // 直接透传响应流，避免 blob() 加载整个文件到内存
    return new Response(response.body, {
      status: 200,
      headers: {
        'Content-Type': response.headers.get('content-type') || 'image/png',
        'Content-Disposition': 'attachment',
      },
    });
  } catch (error) {
    console.error('Error downloading image:', error);
    return NextResponse.json(
      { error: 'Failed to download image' },
      { status: 500 }
    );
  }
}