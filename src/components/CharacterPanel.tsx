'use client';

import { useState } from 'react';
import type { Character } from '@/app/page';

interface Props {
  characters: Character[];
  onAddCharacter: (character: Omit<Character, 'id'>) => void;
  stylePrompt: string;
}

const SPECIES_PRESETS = [
  { emoji: '🦊', name: '여우' },
  { emoji: '🐰', name: '토끼' },
  { emoji: '🦝', name: '너구리' },
  { emoji: '🐼', name: '레드판다' },
  { emoji: '🦥', name: '나무늘보' },
  { emoji: '🐻', name: '곰' },
  { emoji: '🐯', name: '호랑이' },
  { emoji: '🦁', name: '사자' },
];

export default function CharacterPanel({ characters, onAddCharacter, stylePrompt }: Props) {
  const [isAdding, setIsAdding] = useState(false);
  const [newChar, setNewChar] = useState({
    name: '',
    species: '여우',
    appearance: '',
    outfit: 'casual tech startup hoodie',
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState('');

  const generateCharacterPrompt = () => {
    const prompt = `${stylePrompt}, character sheet of ${newChar.name} the ${newChar.species}, ${newChar.appearance}, wearing ${newChar.outfit}, multiple poses and expressions, front view side view three-quarter view, white background, consistent character design --ar 16:9 --v 6.1`;
    setGeneratedPrompt(prompt);
    return prompt;
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    const prompt = generateCharacterPrompt();
    
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, type: 'character' }),
      });
      const data = await res.json();
      
      if (data.imageUrl) {
        onAddCharacter({
          ...newChar,
          referenceImage: data.imageUrl,
        });
        setNewChar({ name: '', species: '여우', appearance: '', outfit: 'casual tech startup hoodie' });
        setIsAdding(false);
        setGeneratedPrompt('');
      }
    } catch (error) {
      console.error('Generation failed:', error);
      // 일단 이미지 없이 추가
      onAddCharacter(newChar);
      setNewChar({ name: '', species: '여우', appearance: '', outfit: 'casual tech startup hoodie' });
      setIsAdding(false);
    }
    
    setIsGenerating(false);
  };

  const copyPrompt = () => {
    const prompt = generateCharacterPrompt();
    navigator.clipboard.writeText(prompt);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">캐릭터 설정</h2>
          <p className="text-white/50 text-sm mt-1">일관된 캐릭터를 먼저 정의하세요</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="bg-white/10 hover:bg-white/20 border border-white/20 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <span>+</span> 캐릭터 추가
        </button>
      </div>

      {/* Character Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {characters.map(char => (
          <div
            key={char.id}
            className="bg-white/5 border border-white/10 rounded-2xl p-4 hover:bg-white/10 transition-colors"
          >
            {char.referenceImage ? (
              <img
                src={char.referenceImage}
                alt={char.name}
                className="w-full aspect-video object-cover rounded-xl mb-4"
              />
            ) : (
              <div className="w-full aspect-video bg-white/5 rounded-xl mb-4 flex items-center justify-center text-4xl">
                {SPECIES_PRESETS.find(s => s.name === char.species)?.emoji || '🐾'}
              </div>
            )}
            <h3 className="text-lg font-bold text-white">{char.name}</h3>
            <p className="text-white/50 text-sm">{char.species}</p>
            <p className="text-white/30 text-xs mt-2 line-clamp-2">{char.appearance}</p>
          </div>
        ))}

        {/* Add Character Card */}
        {isAdding && (
          <div className="bg-white/5 border-2 border-dashed border-purple-500/50 rounded-2xl p-4">
            <div className="space-y-4">
              <input
                type="text"
                placeholder="캐릭터 이름"
                value={newChar.name}
                onChange={(e) => setNewChar(prev => ({ ...prev, name: e.target.value }))}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              
              <div className="flex flex-wrap gap-2">
                {SPECIES_PRESETS.map(species => (
                  <button
                    key={species.name}
                    onClick={() => setNewChar(prev => ({ ...prev, species: species.name }))}
                    className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      newChar.species === species.name
                        ? 'bg-purple-500 text-white'
                        : 'bg-white/10 text-white/70 hover:bg-white/20'
                    }`}
                  >
                    {species.emoji} {species.name}
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="외모 특징 (예: silver fur, blue eyes)"
                value={newChar.appearance}
                onChange={(e) => setNewChar(prev => ({ ...prev, appearance: e.target.value }))}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />

              <input
                type="text"
                placeholder="의상 (예: purple hoodie with logo)"
                value={newChar.outfit}
                onChange={(e) => setNewChar(prev => ({ ...prev, outfit: e.target.value }))}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />

              {generatedPrompt && (
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-xs text-white/50 mb-2">생성된 프롬프트:</p>
                  <p className="text-xs text-white/70 font-mono">{generatedPrompt}</p>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={copyPrompt}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  📋 프롬프트 복사
                </button>
                <button
                  onClick={handleGenerate}
                  disabled={!newChar.name || isGenerating}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {isGenerating ? '생성 중...' : '✨ 생성하기'}
                </button>
              </div>

              <button
                onClick={() => {
                  setIsAdding(false);
                  setGeneratedPrompt('');
                }}
                className="w-full text-white/50 hover:text-white text-sm py-2"
              >
                취소
              </button>
            </div>
          </div>
        )}

        {/* Empty State */}
        {characters.length === 0 && !isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="bg-white/5 border-2 border-dashed border-white/20 rounded-2xl p-8 hover:bg-white/10 hover:border-purple-500/50 transition-all flex flex-col items-center justify-center gap-2 text-white/50 hover:text-white"
          >
            <span className="text-4xl">🎭</span>
            <span>첫 캐릭터를 추가하세요</span>
          </button>
        )}
      </div>
    </div>
  );
}
