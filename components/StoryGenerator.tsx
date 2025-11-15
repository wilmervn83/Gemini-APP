import React, { useState, useCallback } from 'react';
import { enhancePrompt, generateImage, createStoryFromImage, narrateStory, continueEnhancePrompt, continueStoryFromImage, generateConsistentImage } from '../services/geminiService';
import { ASPECT_RATIOS, AspectRatio, StoryGeneratorState } from '../types';
import Loader from './Loader';
import AudioPlayer from './AudioPlayer';
import { DownloadIcon, CopyIcon } from './icons';
import { decode, pcmToWavBlob } from '../utils/audioUtils';

interface StoryGeneratorProps {
  state: StoryGeneratorState;
  setState: React.Dispatch<React.SetStateAction<StoryGeneratorState>>;
}

const StoryGenerator: React.FC<StoryGeneratorProps> = ({ state, setState }) => {
  const { simplePrompt, continuationPrompt, aspectRatio, storyParts } = state;

  // Local state for UI feedback and transient data
  const [isLoading, setIsLoading] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<string>('');
  const [copiedPromptIndex, setCopiedPromptIndex] = useState<number | null>(null);
  const [copiedStoryIndex, setCopiedStoryIndex] = useState<number | null>(null);

  const handleGenerate = useCallback(async () => {
    if (!simplePrompt.trim()) {
      setError('Please enter a prompt to begin.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setState(prev => ({ ...prev, storyParts: [] }));

    try {
      setCurrentStep('Enhancing prompt...');
      const newEnhancedPrompt = await enhancePrompt(simplePrompt);

      setCurrentStep('Generating image...');
      const imageB64 = await generateImage(newEnhancedPrompt, aspectRatio);

      setCurrentStep('Writing story...');
      const newStory = await createStoryFromImage(imageB64, 'image/png', simplePrompt);

      setCurrentStep('Narrating story...');
      const newNarration = await narrateStory(newStory);

      setState(prev => ({
        ...prev,
        storyParts: [{
          enhancedPrompt: newEnhancedPrompt,
          imageB64: imageB64,
          story: newStory,
          narration: newNarration
        }]
      }));

    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
      setCurrentStep('');
    }
  }, [simplePrompt, aspectRatio, setState]);

  const handleContinue = useCallback(async (isAutomatic: boolean) => {
    const userDirection = isAutomatic ? '' : continuationPrompt;
    if (!isAutomatic && !userDirection.trim()) {
      setError('Please enter your idea to continue the story.');
      return;
    }
    if (storyParts.length < 1) {
        setError('Cannot continue a story that hasn\'t started.');
        return;
    }

    setIsContinuing(true);
    setError(null);
    const lastPart = storyParts[storyParts.length - 1];
    const previousStory = storyParts.map(p => p.story).join('\n\n');

    try {
      setCurrentStep('Enhancing continuation prompt...');
      const newEnhancedPrompt = await continueEnhancePrompt(previousStory, userDirection);
      
      setCurrentStep('Generating next image...');
      // Use the previous image as a reference to maintain visual consistency.
      // This uses the 'gemini-2.5-flash-image' model (Nano banana) as requested to keep characters consistent.
      const imageB64 = await generateConsistentImage(newEnhancedPrompt, lastPart.imageB64);

      setCurrentStep('Continuing story...');
      const newStory = await continueStoryFromImage(imageB64, 'image/png', previousStory, simplePrompt);

      setCurrentStep('Narrating next part...');
      const newNarration = await narrateStory(newStory);
      
      setState(prev => ({
          ...prev,
          storyParts: [...prev.storyParts, {
            enhancedPrompt: newEnhancedPrompt,
            imageB64: imageB64,
            story: newStory,
            narration: newNarration
          }],
          continuationPrompt: ''
      }));

    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred during continuation.');
    } finally {
      setIsContinuing(false);
      setCurrentStep('');
    }
  }, [continuationPrompt, storyParts, simplePrompt, setState]);

  const handleDownload = useCallback((dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const handleCopy = useCallback((textToCopy: string, type: 'prompt' | 'story', index: number) => {
    navigator.clipboard.writeText(textToCopy).then(() => {
        if (type === 'prompt') {
            setCopiedPromptIndex(index);
            setTimeout(() => setCopiedPromptIndex(null), 2000);
        } else {
            setCopiedStoryIndex(index);
            setTimeout(() => setCopiedStoryIndex(null), 2000);
        }
    }).catch(err => {
        console.error('Failed to copy text: ', err);
    });
  }, []);

  return (
    <div className="space-y-8">
      <div className="p-6 bg-slate-800/50 rounded-lg border border-slate-700">
        <h2 className="text-xl font-semibold mb-4 text-cyan-300">1. Start with an Idea</h2>
        <div className="space-y-4">
          <textarea
            value={simplePrompt}
            onChange={(e) => setState(prev => ({...prev, simplePrompt: e.target.value}))}
            placeholder="e.g., a cat astronaut floating in space"
            className="w-full p-3 bg-slate-900 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
            rows={3}
            disabled={isLoading || storyParts.length > 0}
          />
          <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 space-y-3 sm:space-y-0">
             <label htmlFor="aspect-ratio" className="font-medium text-slate-300">Aspect Ratio:</label>
             <select
                id="aspect-ratio"
                value={aspectRatio}
                onChange={(e) => setState(prev => ({...prev, aspectRatio: e.target.value as AspectRatio}))}
                className="bg-slate-900 border border-slate-600 rounded-md p-2 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                disabled={isLoading || storyParts.length > 0}
             >
                {ASPECT_RATIOS.map(ratio => <option key={ratio} value={ratio}>{ratio}</option>)}
             </select>
          </div>
          <button
            onClick={handleGenerate}
            disabled={isLoading || !simplePrompt.trim() || storyParts.length > 0}
            className="w-full sm:w-auto px-6 py-3 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
          >
            {isLoading ? 'Creating...' : 'Generate Story'}
          </button>
        </div>
      </div>

      {error && <div className="p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg">{error}</div>}
      
      {isLoading && storyParts.length === 0 && (
        <div className="flex justify-center p-8"><Loader text={currentStep} /></div>
      )}

      {storyParts.map((part, index) => (
        <div key={index} className="space-y-6 animate-fade-in">
          <div className="p-6 bg-slate-800/50 rounded-lg border border-slate-700 space-y-4">
            <h2 className="text-xl font-semibold text-cyan-300">{index === 0 ? 'Part 1: The Beginning' : `Part ${index + 1}: The Story Continues`}</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                 <img src={`data:image/png;base64,${part.imageB64}`} alt={`Generated art for part ${index+1}`} className="rounded-lg shadow-2xl w-full" />
                 <button onClick={() => handleDownload(`data:image/png;base64,${part.imageB64}`, `ai-story-part${index+1}-image.png`)} className="flex items-center justify-center space-x-2 w-full sm:w-auto px-4 py-2 bg-slate-700 text-white font-semibold rounded-lg hover:bg-slate-600 transition-colors">
                    <DownloadIcon /><span>Download Image</span>
                 </button>
              </div>
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-slate-400 mb-1 flex justify-between items-center">
                    <span>Enhanced Prompt:</span>
                    <button onClick={() => handleCopy(part.enhancedPrompt, 'prompt', index)} className="p-1.5 rounded-md hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
                        {copiedPromptIndex === index ? <span className="text-xs text-cyan-400">Copied!</span> : <CopyIcon />}
                    </button>
                  </h3>
                  <p className="p-3 bg-slate-900 rounded-md text-sm text-slate-300 italic">{part.enhancedPrompt}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-400 mb-1 flex justify-between items-center">
                    <span>Story:</span>
                    <button onClick={() => handleCopy(part.story, 'story', index)} className="p-1.5 rounded-md hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
                        {copiedStoryIndex === index ? <span className="text-xs text-cyan-400">Copied!</span> : <CopyIcon />}
                    </button>
                  </h3>
                  <p className="text-slate-200 leading-relaxed">{part.story}</p>
                </div>
                <div>
                   <h3 className="font-semibold text-slate-400 mb-1">Narration:</h3>
                   <AudioPlayer audioBase64={part.narration} />
                   <button onClick={() => {
                        const pcmData = decode(part.narration);
                        const wavBlob = pcmToWavBlob(pcmData, 24000, 1, 16); 
                        const url = URL.createObjectURL(wavBlob);
                        handleDownload(url, `ai-story-part${index+1}-narration.wav`);
                        URL.revokeObjectURL(url);
                   }} className="flex items-center justify-center space-x-2 w-full sm:w-auto px-4 py-2 bg-slate-700 text-white font-semibold rounded-lg hover:bg-slate-600 transition-colors mt-2">
                    <DownloadIcon /><span>Download Audio</span>
                 </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
      
      {isContinuing && <div className="flex justify-center p-8"><Loader text={currentStep} /></div>}

      {storyParts.length > 0 && !isLoading && (
        <div className="p-6 bg-slate-800/50 rounded-lg border border-slate-700 space-y-4 animate-fade-in">
            <h2 className="text-xl font-semibold text-cyan-300">2. Continue The Story</h2>
            <p className="text-slate-400">What happens next? Guide the story or let the AI decide.</p>
            <textarea
                value={continuationPrompt}
                onChange={(e) => setState(prev => ({...prev, continuationPrompt: e.target.value}))}
                placeholder="e.g., suddenly, a friendly alien appears..."
                className="w-full p-3 bg-slate-900 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                rows={2}
                disabled={isContinuing}
            />
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <button
                    onClick={() => handleContinue(false)}
                    disabled={isContinuing || !continuationPrompt.trim()}
                    className="flex-1 px-6 py-3 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
                >
                    {isContinuing ? 'Continuing...' : 'Continue with My Idea'}
                </button>
                <button
                    onClick={() => handleContinue(true)}
                    disabled={isContinuing}
                    className="flex-1 px-6 py-3 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
                >
                    {isContinuing ? 'Continuing...' : 'Continue For Me (AI)'}
                </button>
            </div>
        </div>
      )}

    </div>
  );
};

export default StoryGenerator;