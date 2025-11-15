
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { decode, decodeAudioData } from '../utils/audioUtils';
import { PlayIcon, PauseIcon } from './icons';

interface AudioPlayerProps {
  audioBase64: string | null;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioBase64 }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }

    const setupAudio = async () => {
        if (audioBase64 && audioContextRef.current) {
            setIsReady(false);
            const decodedBytes = decode(audioBase64);
            const buffer = await decodeAudioData(decodedBytes, audioContextRef.current, 24000, 1);
            audioBufferRef.current = buffer;
            setIsReady(true);
        }
    };
    setupAudio();
    
    // Cleanup on unmount or when new audio arrives
    return () => {
        if(sourceRef.current) {
            sourceRef.current.stop();
        }
        setIsPlaying(false);
    }
  }, [audioBase64]);

  const togglePlay = useCallback(() => {
    if (!audioContextRef.current || !audioBufferRef.current || !isReady) return;

    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
    } else {
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBufferRef.current;
      source.connect(audioContextRef.current.destination);
      source.onended = () => {
        setIsPlaying(false);
      };
      source.start();
      sourceRef.current = source;
      setIsPlaying(true);
    }
  }, [isPlaying, isReady]);

  if (!audioBase64) return null;

  return (
    <div className="flex items-center space-x-4 p-3 bg-slate-800 rounded-lg">
      <button 
        onClick={togglePlay} 
        disabled={!isReady}
        className="text-cyan-400 disabled:text-slate-600 disabled:cursor-not-allowed transition-transform duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-slate-800 rounded-full"
        aria-label={isPlaying ? 'Pause narration' : 'Play narration'}
      >
        {isPlaying ? <PauseIcon /> : <PlayIcon />}
      </button>
      <div className="w-full bg-slate-700 rounded-full h-1.5">
        <div className="bg-cyan-500 h-1.5 rounded-full" style={{ width: isReady ? '100%' : '0%' }}></div>
      </div>
      {!isReady && <p className="text-xs text-slate-400">Loading audio...</p>}
    </div>
  );
};

export default AudioPlayer;
