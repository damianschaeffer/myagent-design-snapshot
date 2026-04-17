/**
 * Audio Playback Manager
 * 
 * Controlled audio playback with immediate stop capability for barge-in.
 * Wraps the existing AudioStreamer with state management for the TurnController.
 */

import { AudioStreamer } from '../lib/AudioStreamer';
import { isIOSBrowser } from '@/lib/pwa';

export type AudioPlaybackState = 'idle' | 'playing' | 'stopping';

export interface AudioPlaybackManagerConfig {
  sampleRate: number;
  onStateChange?: (state: AudioPlaybackState) => void;
  onComplete?: () => void;
}

export class AudioPlaybackManager {
  private audioContext: AudioContext | null = null;
  private streamer: AudioStreamer | null = null;
  private state: AudioPlaybackState = 'idle';
  private config: AudioPlaybackManagerConfig;
  private isInitialized: boolean = false;

  constructor(config: Partial<AudioPlaybackManagerConfig> = {}) {
    this.config = {
      sampleRate: 24000,
      ...config,
    };
  }

  /**
   * Initialize the audio context (must be called after user gesture on iOS)
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      this.audioContext = new AudioContext({ sampleRate: this.config.sampleRate });
      
      // iOS requires user gesture to start AudioContext
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      this.streamer = new AudioStreamer(this.audioContext);
      this.streamer.onComplete = () => {
        this.setState('idle');
        this.config.onComplete?.();
      };

      this.isInitialized = true;
      console.log('[AudioPlaybackManager] Initialized');
    } catch (error) {
      console.error('[AudioPlaybackManager] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Play audio chunk
   */
  async play(data: Uint8Array): Promise<void> {
    if (!this.isInitialized || !this.streamer) {
      console.warn('[AudioPlaybackManager] Not initialized, cannot play');
      return;
    }

    if (this.state === 'stopping') {
      console.log('[AudioPlaybackManager] Ignoring audio during stop');
      return;
    }

    try {
      await this.streamer.addPCM16(data);
      if (this.state !== 'playing') {
        this.setState('playing');
      }
    } catch (error) {
      console.error('[AudioPlaybackManager] Play error:', error);
    }
  }

  /**
   * Immediately stop all audio playback (for barge-in)
   */
  stop(): void {
    if (!this.streamer) return;

    console.log('[AudioPlaybackManager] STOP - immediate silence');
    this.setState('stopping');
    this.streamer.stop();
    this.setState('idle');
  }

  /**
   * Resume audio context if suspended (for iOS)
   */
  async resume(): Promise<void> {
    if (this.audioContext?.state === 'suspended') {
      await this.audioContext.resume();
    }
    if (this.streamer) {
      await this.streamer.resume();
    }
  }

  /**
   * Get current playback state
   */
  getState(): AudioPlaybackState {
    return this.state;
  }

  /**
   * Check if currently playing
   */
  isPlaying(): boolean {
    return this.state === 'playing';
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    this.stop();
    if (this.audioContext) {
      this.audioContext.close().catch(console.error);
      this.audioContext = null;
    }
    this.streamer = null;
    this.isInitialized = false;
  }

  private setState(state: AudioPlaybackState): void {
    if (this.state !== state) {
      console.log(`[AudioPlaybackManager] State: ${this.state} -> ${state}`);
      this.state = state;
      this.config.onStateChange?.(state);
    }
  }
}
