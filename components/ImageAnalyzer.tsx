
import React, { useState, useCallback, useRef } from 'react';
import { fileToBase64 } from '../utils/fileUtils';
import { analyzeImage } from '../services/geminiService';
import Loader from './Loader';
import { ImageAnalyzerState } from '../types';

interface ImageAnalyzerProps {
    state: ImageAnalyzerState;
    setState: React.Dispatch<React.SetStateAction<ImageAnalyzerState>>;
}

const ImageAnalyzer: React.FC<ImageAnalyzerProps> = ({ state, setState }) => {
    const { image, prompt, result } = state;

    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            try {
                const base64 = await fileToBase64(file);
                setState(prev => ({
                    ...prev,
                    image: { file, base64 },
                    result: null
                }));
                setError(null);
            } catch (err) {
                setError('Failed to load image.');
            }
        }
    }, [setState]);

    const handleAnalyze = useCallback(async () => {
        if (!image || !prompt.trim()) {
            setError('Please upload an image and provide a question or prompt.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setState(prev => ({...prev, result: null}));
        try {
            const analysisResult = await analyzeImage(image.base64, image.file.type, prompt);
            setState(prev => ({...prev, result: analysisResult}));
        } catch (e: any) {
            setError(e.message || 'Failed to analyze image.');
        } finally {
            setIsLoading(false);
        }
    }, [image, prompt, setState]);
    
    return (
        <div className="space-y-8">
            <div className="p-6 bg-slate-800/50 rounded-lg border border-slate-700 space-y-4">
                <h2 className="text-xl font-semibold text-cyan-300">Image Analyzer</h2>
                 <div 
                    className="w-full p-8 border-2 border-dashed border-slate-600 rounded-lg text-center cursor-pointer hover:border-cyan-500 hover:bg-slate-800 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="image/png, image/jpeg, image/webp"
                        disabled={isLoading}
                    />
                    <p className="text-slate-400">{image ? `Selected: ${image.file.name}` : 'Click to upload an image'}</p>
                </div>

                <textarea
                    value={prompt}
                    onChange={(e) => setState(prev => ({...prev, prompt: e.target.value}))}
                    placeholder="e.g., What is happening in this image? Identify the main objects."
                    className="w-full p-3 bg-slate-900 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                    rows={2}
                    disabled={isLoading || !image}
                />
                 <button
                    onClick={handleAnalyze}
                    disabled={isLoading || !image || !prompt.trim()}
                    className="w-full sm:w-auto px-6 py-3 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-300"
                >
                    {isLoading ? 'Analyzing...' : 'Analyze Image'}
                </button>
            </div>
            
            {error && <div className="p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg">{error}</div>}

            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                {image && (
                    <div className="md:col-span-2 space-y-2">
                        <h3 className="font-semibold text-slate-400">Your Image</h3>
                        <img src={`data:${image.file.type};base64,${image.base64}`} alt="Uploaded for analysis" className="rounded-lg w-full" />
                    </div>
                )}
                {(isLoading || result) && (
                    <div className={`space-y-2 ${image ? 'md:col-span-3' : 'md:col-span-5'}`}>
                        <h3 className="font-semibold text-slate-400">Analysis</h3>
                        {isLoading && <div className="flex justify-center p-8"><Loader text="Analyzing..." /></div>}
                        {result && (
                            <div className="p-4 bg-slate-800 rounded-lg space-y-3">
                                {result.split('\n').map((paragraph, index) => (
                                    <p key={index} className="text-slate-200 leading-relaxed">{paragraph}</p>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ImageAnalyzer;