
import React, { useState } from 'react';
import ApiKeyGuard from './components/ApiKeyGuard';
import ChatSidebar from './components/ChatSidebar';
import { ICONS, IMAGE_SIZES } from './constants';
import { Frame, ImageSize } from './types';
import { GeminiService } from './services/geminiService';

const App: React.FC = () => {
  const [script, setScript] = useState('');
  const [selectedSize, setSelectedSize] = useState<ImageSize>('1K');
  const [frames, setFrames] = useState<Frame[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);

  const handleAnalyzeScript = async () => {
    if (!script.trim() || isAnalyzing) return;
    setIsAnalyzing(true);
    try {
      const analysis = await GeminiService.analyzeScript(script);
      const newFrames: Frame[] = analysis.scenes.map((scene, idx) => ({
        id: `f-${Date.now()}-${idx}`,
        title: scene.title,
        description: scene.description,
        visualPrompt: scene.visualPrompt,
        status: 'pending',
      }));
      setFrames(newFrames);
    } catch (err) {
      alert("Failed to analyze script. Try a simpler version or check your connection.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateSingleFrame = async (frameId: string) => {
    const frame = frames.find(f => f.id === frameId);
    if (!frame || frame.status === 'generating') return;

    setFrames(prev => prev.map(f => f.id === frameId ? { ...f, status: 'generating' } : f));

    try {
      const imageUrl = await GeminiService.generateStoryboardImage(frame.visualPrompt, selectedSize);
      setFrames(prev => prev.map(f => f.id === frameId ? { ...f, status: 'completed', imageUrl } : f));
    } catch (err) {
      console.error(err);
      setFrames(prev => prev.map(f => f.id === frameId ? { ...f, status: 'error' } : f));
    }
  };

  const generateAllFrames = async () => {
    if (isGeneratingAll) return;
    setIsGeneratingAll(true);
    
    // Process frames in sequence to avoid hitting rate limits too hard, 
    // though gemini-3-pro-image handles it reasonably well.
    for (const frame of frames) {
      if (frame.status !== 'completed') {
        await generateSingleFrame(frame.id);
      }
    }
    setIsGeneratingAll(false);
  };

  const clearProject = () => {
    if (window.confirm("Clear current project?")) {
      setFrames([]);
      setScript('');
    }
  };

  return (
    <ApiKeyGuard>
      <div className="flex h-screen overflow-hidden bg-[#0a0a0a]">
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="h-16 border-b border-white/5 px-8 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="display-font text-2xl tracking-tight">STORYBOARD<span className="text-white/40">STUDIO</span></h1>
              <div className="h-4 w-[1px] bg-white/10" />
              <div className="flex gap-2">
                {IMAGE_SIZES.map(size => (
                  <button
                    key={size.value}
                    onClick={() => setSelectedSize(size.value)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all border ${
                      selectedSize === size.value 
                        ? 'bg-white text-black border-white' 
                        : 'text-gray-500 border-white/10 hover:border-white/20'
                    }`}
                  >
                    {size.value}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={clearProject}
                className="p-2 text-gray-500 hover:text-red-400 transition-colors"
              >
                <ICONS.Trash />
              </button>
              {frames.length > 0 && (
                <button
                  onClick={generateAllFrames}
                  disabled={isGeneratingAll}
                  className="px-6 py-2 bg-white text-black text-xs font-bold rounded-full hover:bg-gray-200 transition-all flex items-center gap-2"
                >
                  {isGeneratingAll ? <ICONS.Loader /> : <ICONS.Camera />}
                  GENERATE ALL
                </button>
              )}
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-8">
            {frames.length === 0 ? (
              <div className="max-w-2xl mx-auto py-12 space-y-8">
                <div className="text-center space-y-4">
                  <h2 className="display-font text-4xl">From script to vision.</h2>
                  <p className="text-gray-500 text-lg">Paste your script below to automatically generate a cinematic storyboard.</p>
                </div>
                
                <div className="space-y-4">
                  <textarea
                    value={script}
                    onChange={(e) => setScript(e.target.value)}
                    placeholder="SCENE START: A dark alleyway, rain slicked pavement. COBB walks toward the neon glow..."
                    className="w-full h-64 bg-[#111] border border-white/5 rounded-2xl p-6 text-sm text-gray-300 focus:outline-none focus:border-white/10 transition-all resize-none leading-relaxed"
                  />
                  <button
                    onClick={handleAnalyzeScript}
                    disabled={!script.trim() || isAnalyzing}
                    className="w-full py-4 bg-white text-black font-bold rounded-2xl hover:bg-gray-200 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    {isAnalyzing ? <ICONS.Loader /> : <ICONS.Plus />}
                    {isAnalyzing ? 'ANALYZING SCRIPT...' : 'ANALYZE & SETUP STORYBOARD'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-12">
                {frames.map((frame, index) => (
                  <div key={frame.id} className="group flex flex-col space-y-3">
                    <div className="relative aspect-video bg-[#151515] rounded-xl overflow-hidden border border-white/5 group-hover:border-white/10 transition-all">
                      {frame.imageUrl ? (
                        <img 
                          src={frame.imageUrl} 
                          alt={frame.title} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                          {frame.status === 'generating' ? (
                            <div className="space-y-4">
                              <ICONS.Loader />
                              <p className="text-[10px] text-gray-500 tracking-widest uppercase">Capturing Scene...</p>
                            </div>
                          ) : (
                            <button
                              onClick={() => generateSingleFrame(frame.id)}
                              className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/10 transition-all"
                            >
                              <ICONS.Camera />
                            </button>
                          )}
                        </div>
                      )}
                      
                      <div className="absolute top-3 left-3 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-[10px] font-bold text-white border border-white/10">
                        FRAME {index + 1}
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-white uppercase tracking-wide truncate">{frame.title}</h3>
                      <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed italic">"{frame.description}"</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>

        {/* Chatbot Sidebar */}
        <ChatSidebar />
      </div>
    </ApiKeyGuard>
  );
};

export default App;
