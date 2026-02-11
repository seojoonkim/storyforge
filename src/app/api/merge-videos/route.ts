import { NextRequest, NextResponse } from 'next/server';

const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN;

export async function POST(req: NextRequest) {
  try {
    const { videoUrls, title } = await req.json();

    if (!videoUrls || videoUrls.length === 0) {
      return NextResponse.json({ error: 'Video URLs are required' }, { status: 400 });
    }

    // 비디오가 1개면 그냥 반환
    if (videoUrls.length === 1) {
      return NextResponse.json({ finalVideoUrl: videoUrls[0] });
    }

    if (!REPLICATE_API_TOKEN) {
      // Mock response for development
      return NextResponse.json({ 
        finalVideoUrl: videoUrls[0], // 첫 번째 비디오 반환
        mock: true 
      });
    }

    // Replicate의 ffmpeg 모델 또는 video-concat 사용
    // 또는 클라이언트에서 직접 다운로드 후 로컬에서 합치기 안내
    
    // 여러 비디오를 합치는 Replicate 모델
    const response = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version: 'fofr/video-concat', // 비디오 합치기 모델
        input: {
          videos: videoUrls.join('\n'),
          output_format: 'mp4',
        },
      }),
    });

    if (!response.ok) {
      // Fallback: 개별 비디오 URL들 반환하고 클라이언트에서 처리하도록
      return NextResponse.json({ 
        individualVideos: videoUrls,
        message: 'Auto-merge not available. Download videos and merge locally with FFmpeg.',
        ffmpegCommand: `ffmpeg -i "concat:${videoUrls.map((_: string, i: number) => `video${i}.mp4`).join('|')}" -c copy "${title}.mp4"` 
      });
    }

    const prediction = await response.json();
    
    // Poll for result
    let attempts = 0;
    while (attempts < 60) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const pollResponse = await fetch(
        `https://api.replicate.com/v1/predictions/${prediction.id}`,
        {
          headers: { 'Authorization': `Token ${REPLICATE_API_TOKEN}` },
        }
      );
      const result = await pollResponse.json();

      if (result.status === 'succeeded') {
        return NextResponse.json({ finalVideoUrl: result.output });
      }

      if (result.status === 'failed') {
        return NextResponse.json({ 
          error: 'Merge failed',
          individualVideos: videoUrls 
        }, { status: 500 });
      }

      attempts++;
    }

    return NextResponse.json({ 
      error: 'Merge timeout',
      individualVideos: videoUrls 
    }, { status: 500 });

  } catch (error) {
    console.error('Video merge error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
