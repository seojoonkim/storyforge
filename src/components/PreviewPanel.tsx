'use client';

import type { Scene } from '@/app/page';

interface Props {
  scenes: Scene[];
  title: string;
}

export default function PreviewPanel({ scenes, title }: Props) {
  const completedScenes = scenes.filter(s => s.status === 'video_ready');
  const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);
  const completedDuration = completedScenes.reduce((sum, s) => sum + s.duration, 0);

  const handleExport = async () => {
    const videoUrls = scenes.filter(s => s.videoUrl).map(s => s.videoUrl);
    
    if (videoUrls.length === 0) {
      alert('내보낼 비디오가 없습니다. 먼저 씬 비디오를 생성하세요.');
      return;
    }

    try {
      const res = await fetch('/api/merge-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrls, title }),
      });
      const data = await res.json();
      
      if (data.finalVideoUrl) {
        window.open(data.finalVideoUrl, '_blank');
      }
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">최종 프리뷰</h2>
          <p className="text-white/50 text-sm mt-1">
            {completedDuration}초 / {totalDuration}초 완료
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={completedScenes.length === 0}
          className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          📥 영상 내보내기
        </button>
      </div>

      {/* Progress Bar */}
      <div className="bg-white/10 rounded-full h-2 overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
          style={{ width: `${(completedDuration / totalDuration) * 100}%` }}
        />
      </div>

      {/* Storyboard Preview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {scenes.map((scene, idx) => (
          <div
            key={scene.id}
            className={`bg-white/5 border rounded-xl overflow-hidden ${
              scene.status === 'video_ready' ? 'border-green-500/50' :
              scene.status === 'image_ready' ? 'border-yellow-500/50' : 'border-white/10'
            }`}
          >
            <div className="aspect-video bg-black/30 relative">
              {scene.videoUrl ? (
                <video src={scene.videoUrl} className="w-full h-full object-cover" muted />
              ) : scene.imageUrl ? (
                <img src={scene.imageUrl} alt="" className="w-full h-full object-cover opacity-50" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/20 text-2xl">
                  {idx + 1}
                </div>
              )}
              
              {/* Overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                {scene.status === 'video_ready' && (
                  <span className="bg-green-500 text-white px-2 py-1 rounded text-xs font-medium">
                    ✓ 완료
                  </span>
                )}
                {scene.status === 'image_ready' && (
                  <span className="bg-yellow-500 text-black px-2 py-1 rounded text-xs font-medium">
                    이미지만
                  </span>
                )}
                {scene.status === 'draft' && (
                  <span className="bg-white/20 text-white px-2 py-1 rounded text-xs font-medium">
                    대기중
                  </span>
                )}
              </div>
            </div>
            
            <div className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-white font-medium text-sm">씬 {idx + 1}</span>
                <span className="text-white/50 text-xs">{scene.duration}초</span>
              </div>
              <p className="text-white/40 text-xs line-clamp-2">
                {scene.description || '설명 없음'}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Full Preview */}
      {completedScenes.length > 0 && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">연속 재생 미리보기</h3>
          <div className="aspect-video bg-black rounded-xl overflow-hidden">
            <video 
              controls
              className="w-full h-full"
              poster={scenes.find(s => s.imageUrl)?.imageUrl}
            >
              {completedScenes.map(scene => (
                <source key={scene.id} src={scene.videoUrl} type="video/mp4" />
              ))}
            </video>
          </div>
          <p className="text-white/40 text-xs mt-2 text-center">
            * 개별 씬 미리보기입니다. 최종 내보내기 시 하나의 영상으로 합쳐집니다.
          </p>
        </div>
      )}

      {/* Empty State */}
      {completedScenes.length === 0 && (
        <div className="bg-white/5 border border-dashed border-white/20 rounded-2xl p-12 text-center">
          <p className="text-4xl mb-4">🎬</p>
          <p className="text-white/50">아직 완성된 씬이 없습니다</p>
          <p className="text-white/30 text-sm mt-1">씬 타임라인에서 각 씬의 비디오를 생성하세요</p>
        </div>
      )}
    </div>
  );
}
