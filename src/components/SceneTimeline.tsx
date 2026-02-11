'use client';

import { useState } from 'react';
import type { Character, Scene } from '@/app/page';

interface Props {
  scenes: Scene[];
  characters: Character[];
  onUpdateScene: (sceneId: string, updates: Partial<Scene>) => void;
  stylePrompt: string;
}

const SCENE_TEMPLATES = [
  { label: '오프닝 (로고)', hint: '로고가 빛나며 등장, 캐릭터들이 모여듦' },
  { label: '전개', hint: '메인 액션이 일어나는 장면' },
  { label: '클라이맥스', hint: '가장 임팩트 있는 순간' },
  { label: '클로징 (CTA)', hint: '마무리 + 로고 + 행동 유도' },
];

export default function SceneTimeline({ scenes, characters, onUpdateScene, stylePrompt }: Props) {
  const [activeScene, setActiveScene] = useState<string | null>(scenes[0]?.id || null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);

  const generateScenePrompt = (scene: Scene) => {
    const charNames = characters.map(c => `${c.name} the ${c.species}`).join(', ');
    const charRefs = characters.filter(c => c.referenceImage).map(c => c.referenceImage).join(' ');
    
    let prompt = `${stylePrompt}, ${scene.description}`;
    if (characters.length > 0) {
      prompt += `, featuring ${charNames}`;
    }
    prompt += ` --ar 16:9 --v 6.1`;
    if (charRefs) {
      prompt += ` --cref ${charRefs}`;
    }
    return prompt;
  };

  const handleGenerateImage = async (scene: Scene) => {
    setGeneratingId(scene.id);
    const prompt = generateScenePrompt(scene);
    
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, type: 'scene' }),
      });
      const data = await res.json();
      
      if (data.imageUrl) {
        onUpdateScene(scene.id, { imageUrl: data.imageUrl, status: 'image_ready' });
      }
    } catch (error) {
      console.error('Image generation failed:', error);
    }
    
    setGeneratingId(null);
  };

  const handleGenerateVideo = async (scene: Scene) => {
    if (!scene.imageUrl) return;
    
    setGeneratingId(scene.id);
    
    try {
      const res = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          imageUrl: scene.imageUrl, 
          duration: scene.duration,
          description: scene.description 
        }),
      });
      const data = await res.json();
      
      if (data.videoUrl) {
        onUpdateScene(scene.id, { videoUrl: data.videoUrl, status: 'video_ready' });
      }
    } catch (error) {
      console.error('Video generation failed:', error);
    }
    
    setGeneratingId(null);
  };

  const copyPrompt = (scene: Scene) => {
    const prompt = generateScenePrompt(scene);
    navigator.clipboard.writeText(prompt);
  };

  const activeSceneData = scenes.find(s => s.id === activeScene);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white">씬 타임라인</h2>
        <p className="text-white/50 text-sm mt-1">각 씬의 내용을 정의하고 이미지/비디오를 생성하세요</p>
      </div>

      {/* Timeline */}
      <div className="flex gap-2 overflow-x-auto pb-4">
        {scenes.map((scene, idx) => (
          <button
            key={scene.id}
            onClick={() => setActiveScene(scene.id)}
            className={`flex-shrink-0 w-48 p-4 rounded-xl border-2 transition-all ${
              activeScene === scene.id
                ? 'border-purple-500 bg-purple-500/20'
                : 'border-white/10 bg-white/5 hover:bg-white/10'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold text-white">
                {idx + 1}
              </span>
              <span className="text-xs text-white/50">{scene.duration}초</span>
              <span className={`ml-auto w-2 h-2 rounded-full ${
                scene.status === 'video_ready' ? 'bg-green-500' :
                scene.status === 'image_ready' ? 'bg-yellow-500' : 'bg-white/20'
              }`} />
            </div>
            
            {scene.imageUrl ? (
              <img src={scene.imageUrl} alt="" className="w-full aspect-video object-cover rounded-lg" />
            ) : (
              <div className="w-full aspect-video bg-white/5 rounded-lg flex items-center justify-center text-white/30 text-xs">
                {SCENE_TEMPLATES[idx]?.label || `씬 ${idx + 1}`}
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Scene Editor */}
      {activeSceneData && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Input */}
            <div className="space-y-4">
              <div>
                <label className="text-sm text-white/70 mb-2 block">
                  {SCENE_TEMPLATES[activeSceneData.order - 1]?.label || '씬 설명'}
                </label>
                <p className="text-xs text-white/40 mb-2">
                  💡 {SCENE_TEMPLATES[activeSceneData.order - 1]?.hint || '이 씬에서 무슨 일이 일어나나요?'}
                </p>
                <textarea
                  value={activeSceneData.description}
                  onChange={(e) => onUpdateScene(activeSceneData.id, { description: e.target.value })}
                  placeholder="예: 여우와 너구리가 노트북 앞에서 하이파이브하며 기뻐하는 장면, 화면에 '1M USERS' 표시"
                  className="w-full h-32 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                />
              </div>

              <div className="bg-black/30 rounded-xl p-4">
                <p className="text-xs text-white/50 mb-2">생성될 프롬프트:</p>
                <p className="text-xs text-white/70 font-mono leading-relaxed">
                  {generateScenePrompt(activeSceneData)}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => copyPrompt(activeSceneData)}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl text-sm font-medium transition-colors"
                >
                  📋 프롬프트 복사
                </button>
                <button
                  onClick={() => handleGenerateImage(activeSceneData)}
                  disabled={!activeSceneData.description || generatingId === activeSceneData.id}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-500 text-white py-3 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {generatingId === activeSceneData.id ? '⏳ 생성 중...' : '🖼️ 이미지 생성'}
                </button>
              </div>
            </div>

            {/* Right: Preview */}
            <div className="space-y-4">
              <div className="aspect-video bg-black/30 rounded-xl overflow-hidden flex items-center justify-center">
                {activeSceneData.videoUrl ? (
                  <video src={activeSceneData.videoUrl} controls className="w-full h-full object-cover" />
                ) : activeSceneData.imageUrl ? (
                  <img src={activeSceneData.imageUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-white/30 text-center">
                    <p className="text-4xl mb-2">🎬</p>
                    <p className="text-sm">씬 설명을 입력하고 이미지를 생성하세요</p>
                  </div>
                )}
              </div>

              {activeSceneData.imageUrl && (
                <button
                  onClick={() => handleGenerateVideo(activeSceneData)}
                  disabled={generatingId === activeSceneData.id}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {generatingId === activeSceneData.id ? '⏳ 비디오 생성 중...' : '🎥 비디오 생성 (10초)'}
                </button>
              )}

              {/* Status */}
              <div className="flex items-center gap-4 text-sm">
                <div className={`flex items-center gap-2 ${activeSceneData.imageUrl ? 'text-green-400' : 'text-white/30'}`}>
                  <span className={`w-3 h-3 rounded-full ${activeSceneData.imageUrl ? 'bg-green-500' : 'bg-white/20'}`} />
                  이미지
                </div>
                <div className={`flex items-center gap-2 ${activeSceneData.videoUrl ? 'text-green-400' : 'text-white/30'}`}>
                  <span className={`w-3 h-3 rounded-full ${activeSceneData.videoUrl ? 'bg-green-500' : 'bg-white/20'}`} />
                  비디오
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
