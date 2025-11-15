
import React, { useState, useCallback, useRef } from 'react';
import { fileToBase64 } from '../utils/fileUtils';
import { editImage } from '../services/geminiService';
import Loader from './Loader';
import { DownloadIcon } from './icons';
import { ImageEditorState } from '../types';

interface ImageEditorProps {
    state: ImageEditorState;
    setState: React.Dispatch<React.SetStateAction<ImageEditorState>>;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ state, setState }) => {
    const { originalImage, editedImage, prompt } = state;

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
                    originalImage: { file, base64 },
                    editedImage: null
                }));
                setError(null);
            } catch (err) {
                setError('Failed to load image.');
            }
        }
    }, [setState]);

    const handleEdit = useCallback(async () => {
        if (!originalImage || !prompt.trim()) {
            setError('Please upload an image and provide an editing prompt.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setState(prev => ({...prev, editedImage: null}));
        try {
            const result = await editImage(originalImage.base64, originalImage.file.type, prompt);
            setState(prev => ({...prev, editedImage: result}));
        } catch (e: any) {
            setError(e.message || 'Failed to edit image.');
        } finally {
            setIsLoading(false);
        }
    }, [originalImage, prompt, setState]);

    const handleDownloadEditedImage = useCallback(() => {
        if (!editedImage) return;
        const link = document.createElement('a');
        link.href = `data:image/png;base64,${editedImage}`;
        link.download = 'ai-creative-suite-edited.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [editedImage]);
    
    return (
        <div className="space-y-8">
            <div className="p-6 bg-slate-800/50 rounded-lg border border-slate-700 space-y-4">
                <h2 className="text-xl font-semibold text-cyan-300">Image Editor</h2>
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
                    <p className="text-slate-400">{originalImage ? `Selected: ${originalImage.file.name}` : 'Click to upload an image'}</p>
                </div>

                <textarea
                    value={prompt}
                    onChange={(e) => setState(prev => ({...prev, prompt: e.target.value}))}
                    placeholder="e.g., add a retro filter, make it look like a watercolor painting..."
                    className="w-full p-3 bg-slate-900 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                    rows={2}
                    disabled={isLoading || !originalImage}
                />
                 <button
                    onClick={handleEdit}
                    disabled={isLoading || !originalImage || !prompt.trim()}
                    className="w-full sm:w-auto px-6 py-3 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-300"
                >
                    {isLoading ? 'Editing...' : 'Edit Image'}
                </button>
            </div>
            
            {error && <div className="p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg">{error}</div>}

            {isLoading && !editedImage && <div className="flex justify-center p-8"><Loader text="Applying edits..." /></div>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {originalImage && (
                    <div className="space-y-2">
                        <h3 className="font-semibold text-slate-400">Original</h3>
                        <img src={`data:${originalImage.file.type};base64,${originalImage.base64}`} alt="Original" className="rounded-lg w-full" />
                    </div>
                )}
                 {editedImage && (
                    <div className="space-y-2">
                        <h3 className="font-semibold text-slate-400">Edited</h3>
                        <img src={`data:image/png;base64,${editedImage}`} alt="Edited" className="rounded-lg w-full" />
                        <button
                            onClick={handleDownloadEditedImage}
                            disabled={isLoading}
                            className="flex items-center justify-center space-x-2 px-4 py-2 bg-slate-700 text-white font-semibold rounded-lg hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors w-full sm:w-auto mt-2"
                        >
                            <DownloadIcon />
                            <span>Download Image (.png)</span>
                        </button>
                    </div>
                )}
            </div>

        </div>
    );
};

export default ImageEditor;