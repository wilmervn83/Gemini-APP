
export enum Tab {
  STORY_GENERATOR = 'Story Generator',
  IMAGE_EDITOR = 'Image Editor',
  IMAGE_ANALYZER = 'Image Analyzer',
}

export const ASPECT_RATIOS = ["1:1", "16:9", "9:16", "4:3", "3:4"] as const;
export type AspectRatio = typeof ASPECT_RATIOS[number];

export interface StoryPart {
  enhancedPrompt: string;
  imageB64: string;
  story: string;
  narration: string;
}

export interface StoryGeneratorState {
  simplePrompt: string;
  continuationPrompt: string;
  aspectRatio: AspectRatio;
  storyParts: StoryPart[];
}

export interface ImageEditorState {
    originalImage: {file: File, base64: string} | null;
    editedImage: string | null;
    prompt: string;
}

export interface ImageAnalyzerState {
    image: {file: File, base64: string} | null;
    prompt: string;
    result: string | null;
}