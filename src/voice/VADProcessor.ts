/**
 * VAD Processor - Voice Activity Detection
 * 
 * Lightweight RMS-based VAD using Web Audio API.
 * No external libraries - pure energy detection with echo cancellation support.
 * 
 * Key Features:
 * 1. RMS energy-based speech detection (not transcript-based)
 * 2. Configurable silence threshold for end-of-utterance
 * 3. Smoothing to reduce false positives from transient noise
 * 4. Echo cancellation awareness (reduces false triggers from TTS playback)
 * 
 * CRITICAL: sampleRate must match the input AudioContext (16kHz for Gemini)
 */

import { VADConfig, VADState, DEFAULT_VAD_CONFIG } from './types';

export type VADEventCallback = (event: 'speech_start' | 'speech_end', data: {
  timestamp: number;
  energy?: number;
  silenceDurationMs?: number;
  speechDurationMs?: number;
}) => void;

export class VADProcessor {
  private config: VADConfig;
  private state: VADState;
  private callback: VADEventCallback | null = null;
  private energyBuffer: number[] = [];
  private isEchoSuppressed: boolean = false;
  private lastEchoSuppressionAt: number = 0;
  private readonly ECHO_SUPPRESSION_DURATION_MS = 200; // Ignore mic input briefly after TTS
  private calibrationSamples: number[] = [];
  private isCalibrating: boolean = true;
  private calibrationStartedAt: number = 0;
  private readonly CALIBRATION_DURATION_MS = 500; // First 500ms for baseline noise

  constructor(config: Partial<VADConfig> = {}) {
    this.config = { ...DEFAULT_VAD_CONFIG, ...config };
    this.state = {
      isSpeaking: false,
      currentEnergy: 0,
      smoothedEnergy: 0,
      speechStartedAt: null,
      silenceStartedAt: null,
    };
    this.calibrationStartedAt = Date.now();
    
    console.log('[VAD] 🎤 Initialized with config:', {
      sampleRate: this.config.sampleRate,
      energyThreshold: this.config.energyThreshold,
      silenceThresholdMs: this.config.silenceThresholdMs,
      speechMinDurationMs: this.config.speechMinDurationMs,
      smoothingWindowMs: this.config.smoothingWindowMs,
    });
  }

  /**
   * Set callback for VAD events
   */
  setCallback(callback: VADEventCallback): void {
    this.callback = callback;
  }

  /**
   * Suppress VAD briefly to avoid echo from TTS playback
   */
  suppressForEcho(): void {
    this.isEchoSuppressed = true;
    this.lastEchoSuppressionAt = Date.now();
  }

  /**
   * Process audio samples and detect speech
   * @param samples Float32Array of audio samples (mono, normalized -1 to 1)
   */
  processAudio(samples: Float32Array): void {
    const now = Date.now();
    
    // Check echo suppression timeout
    if (this.isEchoSuppressed) {
      if (now - this.lastEchoSuppressionAt > this.ECHO_SUPPRESSION_DURATION_MS) {
        this.isEchoSuppressed = false;
      } else {
        // Still suppressed - don't process
        return;
      }
    }

    // Calculate RMS energy
    const energy = this.calculateRMS(samples);
    this.state.currentEnergy = energy;
    
    // Calibration phase: collect baseline noise samples
    if (this.isCalibrating) {
      this.calibrationSamples.push(energy);
      if (now - this.calibrationStartedAt > this.CALIBRATION_DURATION_MS) {
        this.finishCalibration();
      }
      return; // Don't detect speech during calibration
    }
    
    // Apply smoothing
    this.energyBuffer.push(energy);
    // FIXED: Calculate buffer size based on actual sample rate and buffer size
    // At 16kHz with 4096 samples per buffer, each buffer is ~256ms
    // smoothingWindowMs / ms_per_buffer
    const msPerBuffer = (samples.length / this.config.sampleRate) * 1000;
    const maxBufferSize = Math.max(2, Math.ceil(this.config.smoothingWindowMs / msPerBuffer));
    if (this.energyBuffer.length > maxBufferSize) {
      this.energyBuffer.shift();
    }
    this.state.smoothedEnergy = this.energyBuffer.reduce((a, b) => a + b, 0) / this.energyBuffer.length;

    const isSpeechDetected = this.state.smoothedEnergy > this.config.energyThreshold;

    if (isSpeechDetected) {
      this.handleSpeechDetected(now);
    } else {
      this.handleSilenceDetected(now);
    }
  }

  private finishCalibration(): void {
    this.isCalibrating = false;
    
    if (this.calibrationSamples.length > 0) {
      // Calculate average noise floor
      const avgNoise = this.calibrationSamples.reduce((a, b) => a + b, 0) / this.calibrationSamples.length;
      const maxNoise = Math.max(...this.calibrationSamples);
      
      // Set threshold slightly above max observed noise
      const calibratedThreshold = Math.max(
        this.config.energyThreshold, // Never go below configured minimum
        maxNoise * 1.5, // 1.5x the max noise
        avgNoise * 2.5  // 2.5x the average noise
      );
      
      console.log('[VAD] 🎤 Calibration complete:', {
        samples: this.calibrationSamples.length,
        avgNoise: avgNoise.toFixed(6),
        maxNoise: maxNoise.toFixed(6),
        originalThreshold: this.config.energyThreshold,
        calibratedThreshold: calibratedThreshold.toFixed(6),
      });
      
      this.config.energyThreshold = calibratedThreshold;
    }
    
    this.calibrationSamples = [];
  }

  private handleSpeechDetected(now: number): void {
    this.state.silenceStartedAt = null;

    if (!this.state.isSpeaking) {
      // Potential speech start
      if (this.state.speechStartedAt === null) {
        this.state.speechStartedAt = now;
      } else {
        // Check if speech has been sustained long enough
        const speechDuration = now - this.state.speechStartedAt;
        if (speechDuration >= this.config.speechMinDurationMs) {
          this.state.isSpeaking = true;
          this.emitEvent('speech_start', {
            timestamp: now,
            energy: this.state.smoothedEnergy,
          });
        }
      }
    }
    // If already speaking, just continue
  }

  private handleSilenceDetected(now: number): void {
    if (this.state.isSpeaking) {
      // Potential speech end
      if (this.state.silenceStartedAt === null) {
        this.state.silenceStartedAt = now;
      } else {
        // Check if silence has been sustained long enough
        const silenceDuration = now - this.state.silenceStartedAt;
        if (silenceDuration >= this.config.silenceThresholdMs) {
          const speechDuration = this.state.speechStartedAt 
            ? this.state.silenceStartedAt - this.state.speechStartedAt 
            : 0;
          
          this.state.isSpeaking = false;
          this.state.speechStartedAt = null;
          this.state.silenceStartedAt = null;
          
          this.emitEvent('speech_end', {
            timestamp: now,
            silenceDurationMs: silenceDuration,
            speechDurationMs: speechDuration,
          });
        }
      }
    } else {
      // Not speaking - reset speech start tracker
      this.state.speechStartedAt = null;
      this.state.silenceStartedAt = null;
    }
  }

  private calculateRMS(samples: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      sum += samples[i] * samples[i];
    }
    return Math.sqrt(sum / samples.length);
  }

  private emitEvent(
    type: 'speech_start' | 'speech_end',
    data: { timestamp: number; energy?: number; silenceDurationMs?: number; speechDurationMs?: number }
  ): void {
    console.log(`[VAD] 🎤 Event: ${type}`, {
      ...data,
      smoothedEnergy: this.state.smoothedEnergy.toFixed(6),
      threshold: this.config.energyThreshold.toFixed(6),
    });
    if (this.callback) {
      this.callback(type, data);
    }
  }

  /**
   * Get current VAD state for diagnostics
   */
  getState(): VADState {
    return { ...this.state };
  }

  /**
   * Force end of speech (e.g., when disconnecting)
   */
  forceEndSpeech(): void {
    if (this.state.isSpeaking) {
      const now = Date.now();
      const speechDuration = this.state.speechStartedAt 
        ? now - this.state.speechStartedAt 
        : 0;
      
      this.state.isSpeaking = false;
      this.state.speechStartedAt = null;
      this.state.silenceStartedAt = null;
      
      this.emitEvent('speech_end', {
        timestamp: now,
        silenceDurationMs: 0,
        speechDurationMs: speechDuration,
      });
    }
  }

  /**
   * Reset VAD state
   */
  reset(): void {
    console.log('[VAD] 🎤 Resetting');
    this.state = {
      isSpeaking: false,
      currentEnergy: 0,
      smoothedEnergy: 0,
      speechStartedAt: null,
      silenceStartedAt: null,
    };
    this.energyBuffer = [];
    this.isEchoSuppressed = false;
    this.calibrationSamples = [];
    this.isCalibrating = true;
    this.calibrationStartedAt = Date.now();
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<VADConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('[VAD] 🎤 Config updated:', this.config);
  }
}
