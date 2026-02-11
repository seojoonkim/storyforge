import { NextRequest, NextResponse } from 'next/server';

// Leonardo.ai API 또는 Replicate Flux 사용
const LEONARDO_API_KEY = process.env.LEONARDO_API_KEY;
const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN;

export async function POST(req: NextRequest) {
  try {
    const { prompt, type } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    // Replicate Flux Pro 사용 (Leonardo 없으면)
    if (REPLICATE_API_TOKEN) {
      const response = await fetch('https://api.replicate.com/v1/predictions', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${REPLICATE_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version: 'black-forest-labs/flux-1.1-pro',
          input: {
            prompt,
            aspect_ratio: '16:9',
            output_format: 'webp',
            output_quality: 90,
          },
        }),
      });

      const prediction = await response.json();

      // Poll for result
      let result = prediction;
      while (result.status !== 'succeeded' && result.status !== 'failed') {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const pollResponse = await fetch(
          `https://api.replicate.com/v1/predictions/${result.id}`,
          {
            headers: { 'Authorization': `Token ${REPLICATE_API_TOKEN}` },
          }
        );
        result = await pollResponse.json();
      }

      if (result.status === 'succeeded') {
        return NextResponse.json({ 
          imageUrl: result.output,
          type 
        });
      } else {
        return NextResponse.json({ error: 'Generation failed' }, { status: 500 });
      }
    }

    // Leonardo.ai 사용
    if (LEONARDO_API_KEY) {
      // Create generation
      const createResponse = await fetch('https://cloud.leonardo.ai/api/rest/v1/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LEONARDO_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          modelId: 'e71a1c2f-4f80-4800-934f-2c68979d8cc8', // Leonardo Diffusion XL
          width: 1344,
          height: 768,
          num_images: 1,
        }),
      });

      const createData = await createResponse.json();
      const generationId = createData.sdGenerationJob?.generationId;

      if (!generationId) {
        return NextResponse.json({ error: 'Failed to start generation' }, { status: 500 });
      }

      // Poll for result
      let attempts = 0;
      while (attempts < 60) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const statusResponse = await fetch(
          `https://cloud.leonardo.ai/api/rest/v1/generations/${generationId}`,
          {
            headers: { 'Authorization': `Bearer ${LEONARDO_API_KEY}` },
          }
        );
        const statusData = await statusResponse.json();
        
        if (statusData.generations_by_pk?.status === 'COMPLETE') {
          const imageUrl = statusData.generations_by_pk.generated_images?.[0]?.url;
          return NextResponse.json({ imageUrl, type });
        }
        
        attempts++;
      }

      return NextResponse.json({ error: 'Generation timeout' }, { status: 500 });
    }

    // No API key - return mock for development
    return NextResponse.json({ 
      imageUrl: `https://picsum.photos/1344/768?random=${Date.now()}`,
      type,
      mock: true 
    });

  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
