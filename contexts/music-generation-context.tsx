"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { MusicTrack } from '@/types/music-generation';

interface GenerationError {
  message: string;
  action?: string;
  creditStatus?: "refunded" | "not_charged";
}

interface MusicGenerationState {
  isGenerating: boolean;
  progressPercent: number;
  generationProgress: string;
  generatedMusicUrl: string | null;
  generatedMusicTitle: string | null;
  generatedMusicDuration: string | null;
  generatedMusicTracks: MusicTrack[];
  generationError: GenerationError | null;
}

interface MusicGenerationContextType extends MusicGenerationState {
  setIsGenerating: (value: boolean) => void;
  setProgressPercent: (value: number) => void;
  setGenerationProgress: (value: string) => void;
  setGeneratedMusicUrl: (value: string | null) => void;
  setGeneratedMusicTitle: (value: string | null) => void;
  setGeneratedMusicDuration: (value: string | null) => void;
  setGeneratedMusicTracks: (tracks: MusicTrack[]) => void;
  setGenerationError: (error: GenerationError | null) => void;
  resetGeneration: () => void;
}

const MusicGenerationContext = createContext<MusicGenerationContextType | undefined>(undefined);

export function MusicGenerationProvider({ children }: { children: ReactNode }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [generationProgress, setGenerationProgress] = useState("");
  const [generatedMusicUrl, setGeneratedMusicUrl] = useState<string | null>(null);
  const [generatedMusicTitle, setGeneratedMusicTitle] = useState<string | null>(null);
  const [generatedMusicDuration, setGeneratedMusicDuration] = useState<string | null>(null);
  const [generatedMusicTracks, setGeneratedMusicTracks] = useState<MusicTrack[]>([]);
  const [generationError, setGenerationError] = useState<GenerationError | null>(null);

  const resetGeneration = () => {
    setIsGenerating(false);
    setProgressPercent(0);
    setGenerationProgress("");
    setGeneratedMusicUrl(null);
    setGeneratedMusicTitle(null);
    setGeneratedMusicDuration(null);
    setGeneratedMusicTracks([]);
    setGenerationError(null);
  };

  return (
    <MusicGenerationContext.Provider
      value={{
        isGenerating,
        progressPercent,
        generationProgress,
        generatedMusicUrl,
        generatedMusicTitle,
        generatedMusicDuration,
        generatedMusicTracks,
        generationError,
        setIsGenerating,
        setProgressPercent,
        setGenerationProgress,
        setGeneratedMusicUrl,
        setGeneratedMusicTitle,
        setGeneratedMusicDuration,
        setGeneratedMusicTracks,
        setGenerationError,
        resetGeneration,
      }}
    >
      {children}
    </MusicGenerationContext.Provider>
  );
}

export function useMusicGeneration() {
  const context = useContext(MusicGenerationContext);
  if (context === undefined) {
    throw new Error('useMusicGeneration must be used within a MusicGenerationProvider');
  }
  return context;
}

