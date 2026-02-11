'use client';

import { useState } from 'react';
import CharacterPanel from '@/components/CharacterPanel';
import SceneTimeline from '@/components/SceneTimeline';
import PreviewPanel from '@/components/PreviewPanel';

export interface Character {
  id: string;
  name: string;
  species: string;
  appearance: string;
  outfit: string;
  referenceImage?: string;
}

export interface Scene {
  id: string;
  order: number;
  duration: number;
  description: string;
  imageUrl?: string;
  videoUrl?: string;
  status: 'draft' | 'image_ready' | 'video_ready';
}

export interface Project {
  title: string;
  style: string;
  characters: Character[];
  scenes: Scene[];
}

const STYLE_PRESETS = [
  { id: 'zootopia', name: '주토피아', prompt: 'Zootopia style 3D animation, Pixar quality rendering, vibrant saturated colors, cinematic lighting, anthropomorphic animals' },
  { id: 'ghibli', name: '지브리', prompt: 'Studio Ghibli style, watercolor aesthetic, soft lighting, whimsical atmosphere, hand-drawn animation feel' },
  { id: 'pixar', name: '픽사', prompt: 'Pixar 3D animation style, expressive characters, vibrant colors, detailed textures, cinematic lighting' },
  { id: 'anime', name: '애니메', prompt: 'Modern anime style, detailed character design, dynamic poses, vibrant colors, cel shading' },
];

export default function Home() {
  const [project, setProject] = useState<Project>({
    title: 'Hashed Vibe Labs 홍보 영상',
    style: 'zootopia',
    characters: [],
    scenes: [
      { id: '1', order: 1, duration: 10, description: '', status: 'draft' },
      { id: '2', order: 2, duration: 10, description: '', status: 'draft' },
      { id: '3', order: 3, duration: 10, description: '', status: 'draft' },
      { id: '4', order: 4, duration: 10, description: '', status: 'draft' },
    ],
  });

  const [activeTab, setActiveTab] = useState<'characters' | 'scenes' | 'preview'>('characters');

  const addCharacter = (character: Omit<Character, 'id'>) => {
    setProject(prev => ({
      ...prev,
      characters: [...prev.characters, { ...character, id: crypto.randomUUID() }],
    }));
  };

  const updateScene = (sceneId: string, updates: Partial<Scene>) => {
    setProject(prev => ({
      ...prev,
      scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, ...updates } : s),
    }));
  };

  const selectedStyle = STYLE_PRESETS.find(s => s.id === project.style);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-xl">
                🎬
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">StoryForge</h1>
                <p className="text-xs text-white/50">AI Video Production Pipeline</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={project.style}
                onChange={(e) => setProject(prev => ({ ...prev, style: e.target.value }))}
                className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {STYLE_PRESETS.map(style => (
                  <option key={style.id} value={style.id} className="bg-slate-800">
                    {style.name} 스타일
                  </option>
                ))}
              </select>
              <button className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity">
                내보내기
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="border-b border-white/10 bg-black/10">
        <div className="max-w-7xl mx-auto px-6">
          <nav className="flex gap-1">
            {[
              { id: 'characters', label: '🎭 캐릭터', count: project.characters.length },
              { id: 'scenes', label: '🎬 씬 타임라인', count: project.scenes.length },
              { id: 'preview', label: '👁️ 프리뷰', count: null },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-6 py-3 text-sm font-medium transition-colors relative ${
                  activeTab === tab.id
                    ? 'text-white'
                    : 'text-white/50 hover:text-white/80'
                }`}
              >
                {tab.label}
                {tab.count !== null && (
                  <span className="ml-2 px-2 py-0.5 rounded-full bg-white/20 text-xs">
                    {tab.count}
                  </span>
                )}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500" />
                )}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {activeTab === 'characters' && (
          <CharacterPanel
            characters={project.characters}
            onAddCharacter={addCharacter}
            stylePrompt={selectedStyle?.prompt || ''}
          />
        )}
        {activeTab === 'scenes' && (
          <SceneTimeline
            scenes={project.scenes}
            characters={project.characters}
            onUpdateScene={updateScene}
            stylePrompt={selectedStyle?.prompt || ''}
          />
        )}
        {activeTab === 'preview' && (
          <PreviewPanel
            scenes={project.scenes}
            title={project.title}
          />
        )}
      </div>
    </main>
  );
}
