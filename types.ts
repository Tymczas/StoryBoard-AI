
export interface Frame {
  id: string;
  title: string;
  description: string;
  visualPrompt: string;
  imageUrl?: string;
  status: 'pending' | 'generating' | 'completed' | 'error';
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export type ImageSize = '1K' | '2K' | '4K';

export interface ScriptAnalysis {
  scenes: {
    title: string;
    description: string;
    visualPrompt: string;
  }[];
}

// Define the AIStudio interface separately to match the expected type name in the global context
export interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
}

declare global {
  interface Window {
    // Fixed: Use the 'AIStudio' type name and add 'readonly' modifier to match platform definitions
    readonly aistudio: AIStudio;
  }
}
