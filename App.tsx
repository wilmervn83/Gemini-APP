
import React, { useState, useCallback } from 'react';
import { Tab, StoryGeneratorState, ImageEditorState, ImageAnalyzerState } from './types';
import StoryGenerator from './components/StoryGenerator';
import ImageEditor from './components/ImageEditor';
import ImageAnalyzer from './components/ImageAnalyzer';
import { StoryIcon, EditIcon, AnalyzeIcon } from './components/icons';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.STORY_GENERATOR);

  // Lifted state for all components to preserve progress
  const [storyGeneratorState, setStoryGeneratorState] = useState<StoryGeneratorState>({
    simplePrompt: '',
    continuationPrompt: '',
    aspectRatio: '1:1',
    storyParts: [],
  });

  const [imageEditorState, setImageEditorState] = useState<ImageEditorState>({
    originalImage: null,
    editedImage: null,
    prompt: '',
  });

  const [imageAnalyzerState, setImageAnalyzerState] = useState<ImageAnalyzerState>({
    image: null,
    prompt: 'Describe this image in detail.',
    result: null,
  });


  const renderTabContent = useCallback(() => {
    switch (activeTab) {
      case Tab.IMAGE_EDITOR:
        return <ImageEditor state={imageEditorState} setState={setImageEditorState} />;
      case Tab.IMAGE_ANALYZER:
        return <ImageAnalyzer state={imageAnalyzerState} setState={setImageAnalyzerState} />;
      case Tab.STORY_GENERATOR:
      default:
        return <StoryGenerator state={storyGeneratorState} setState={setStoryGeneratorState} />;
    }
  }, [activeTab, storyGeneratorState, imageEditorState, imageAnalyzerState]);

  const tabs = [
    { id: Tab.STORY_GENERATOR, label: 'Story Generator', icon: <StoryIcon /> },
    { id: Tab.IMAGE_EDITOR, label: 'Image Editor', icon: <EditIcon /> },
    { id: Tab.IMAGE_ANALYZER, label: 'Image Analyzer', icon: <AnalyzeIcon /> },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans">
      <header className="sticky top-0 z-10 bg-slate-900/50 backdrop-blur-lg border-b border-slate-700">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-cyan-400">AI Creative Suite</h1>
          </div>
          <nav className="flex space-x-1 sm:space-x-2 border-b-2 border-slate-800">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-3 py-3 text-sm sm:text-base font-medium rounded-t-lg transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-slate-900 ${
                  activeTab === tab.id
                    ? 'border-b-2 border-cyan-400 text-cyan-400'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="container mx-auto p-4 sm:p-6">
        {renderTabContent()}
      </main>
    </div>
  );
};

export default App;