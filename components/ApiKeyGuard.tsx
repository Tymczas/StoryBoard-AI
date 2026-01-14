
import React, { useEffect, useState } from 'react';

interface ApiKeyGuardProps {
  children: React.ReactNode;
}

const ApiKeyGuard: React.FC<ApiKeyGuardProps> = ({ children }) => {
  const [hasKey, setHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      const isSelected = await window.aistudio.hasSelectedApiKey();
      setHasKey(isSelected);
    };
    checkKey();
  }, []);

  const handleOpenSelect = async () => {
    try {
      await window.aistudio.openSelectKey();
      // Per instructions: assume success and proceed
      setHasKey(true);
    } catch (err) {
      console.error("Failed to open key selector", err);
    }
  };

  if (hasKey === null) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Initializing...</div>
      </div>
    );
  }

  if (!hasKey) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full space-y-8">
          <div>
            <h1 className="display-font text-5xl text-white mb-4">StoryBoard AI</h1>
            <p className="text-gray-400 text-lg">
              Unlock the power of professional cinematic pre-visualization.
            </p>
          </div>
          
          <div className="bg-[#151515] p-8 rounded-2xl border border-white/5 space-y-6">
            <p className="text-sm text-gray-300">
              This app uses Gemini Pro models which require a paid API key from a Google Cloud project with billing enabled.
            </p>
            
            <a 
              href="https://ai.google.dev/gemini-api/docs/billing" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block text-sm text-blue-400 hover:text-blue-300 transition-colors underline"
            >
              Learn more about Gemini API Billing
            </a>

            <button
              onClick={handleOpenSelect}
              className="w-full py-4 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-all active:scale-95"
            >
              Select API Key to Begin
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ApiKeyGuard;
