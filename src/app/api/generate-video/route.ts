import { NextRequest, NextResponse } from 'next/server';

const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN;

export async function POST(req: NextRequest) {
  try {
    const { imageUrl, duration, description } = await req.json();

    if (!imageUrl) {
      return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
    }

    if (!REPLICATE_API_TOKEN) {
      // Mock response for development
      return NextResponse.json({ 
        videoUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
        mock: true 
      });
    }

    // Replicate - Wan 2.1 Image to Video
    const response = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version: 'wan-video/wan-2.1-i2v', // Wan 2.1 Image to Video
        input: {
          image: imageUrl,
          prompt: description || 'smooth animation, cinematic motion',
          num_frames: duration === 10 ? 81 : 41, // ~10초 또는 ~5초
          fps: 8,
        },
      }),
    });

    if (!response.ok) {
      // Try alternative model: Kling
      const klingResponse = await fetch('https://api.replicate.com/v1/predictions', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${REPLICATE_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version: 'lucataco/kling-v1-5',
          input: {
            image: imageUrl,
            prompt: description || 'smooth cinematic animation',
            duration: '10',
          },
        }),
      });
      
      if (!klingResponse.ok) {
        return NextResponse.json({ error: 'Video generation failed' }, { status: 500 });
      }
      
      const prediction = await klingResponse.json();
      return pollForResult(prediction.id);
    }

    const prediction = await response.json();
    return pollForResult(prediction.id);

  } catch (error) {
    console.error('Video generation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function pollForResult(predictionId: string) {
  let attempts = 0;
  const maxAttempts = 120; // 2분 대기

  while (attempts < maxAttempts) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const pollResponse = await fetch(
      `https://api.replicate.com/v1/predictions/${predictionId}`,
      {
        headers: { 'Authorization': `Token ${process.env.REPLICATE_API_TOKEN}` },
      }
    );
    const result = await pollResponse.json();

    if (result.status === 'succeeded') {
      const videoUrl = Array.isArray(result.output) ? result.output[0] : result.output;
      return NextResponse.json({ videoUrl });
    }

    if (result.status === 'failed') {
      return NextResponse.json({ error: 'Video generation failed', details: result.error }, { status: 500 });
    }

    attempts++;
  }

  return NextResponse.json({ error: 'Video generation timeout' }, { status: 500 });
}
