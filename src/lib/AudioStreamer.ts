import { isIOSBrowser } from './pwa';

export class AudioStreamer {
  private sampleRate: number = 24000;
  // INCREASED buffer size from 7680 to 9600 (400ms at 24kHz) for smoother playback
  private bufferSize: number = 9600;
  private audioQueue: Float32Array[] = [];
  private isPlaying: boolean = false;
  private isStreamComplete: boolean = false;
  private checkInterval: number | null = null;
  private scheduledTime: number = 0;
  // CRITICAL FIX: Increased initial buffer from 0.15 to 0.25s for greeting smoothness
  // Short greetings need more buffer time to avoid choppy TTS startup
  private initialBufferTime: number = 0.25;
  private iosKeepAliveInterval: number | null = null;
  // Track all active audio sources so we can cancel them on stop
  private activeSources: Set<AudioBufferSourceNode> = new Set();
  // CRITICAL FIX: Wait for 2 chunks before starting playback for smooth greeting
  // Starting on 1 chunk caused choppy audio on initial greeting
  private minChunksBeforePlay: number = 2;
  private chunksReceived: number = 0;
  private isWarmedUp: boolean = false;
  public gainNode: GainNode;
  public source: AudioBufferSourceNode;
  private endOfQueueAudioSource: AudioBufferSourceNode | null = null;
  public onComplete = () => {};

  constructor(public context: AudioContext) {
    this.gainNode = this.context.createGain();
    this.source = this.context.createBufferSource();
    this.gainNode.connect(this.context.destination);
    this.addPCM16 = this.addPCM16.bind(this);
    
    // iOS-specific: Start keep-alive to prevent AudioContext suspension
    if (isIOSBrowser()) {
      this.startIOSKeepAlive();
    }
  }

  /**
   * iOS WebKit suspends AudioContext aggressively when idle.
   * This runs a silent oscillator periodically to keep it alive.
   */
  private startIOSKeepAlive() {
    if (this.iosKeepAliveInterval) return;
    
    this.iosKeepAliveInterval = window.setInterval(async () => {
      if (this.context.state === 'suspended') {
        console.log('[AudioStreamer] iOS: Resuming suspended AudioContext');
        try {
          await this.context.resume();
        } catch (e) {
          console.error('[AudioStreamer] iOS: Failed to resume AudioContext', e);
        }
      }
    }, 1000);
  }

  private _processPCM16Chunk(chunk: Uint8Array): Float32Array {
    const float32Array = new Float32Array(chunk.length / 2);
    const dataView = new DataView(chunk.buffer, chunk.byteOffset, chunk.byteLength);
    for (let i = 0; i < chunk.length / 2; i++) {
      const int16 = dataView.getInt16(i * 2, true);
      float32Array[i] = int16 / 32768;
    }
    return float32Array;
  }

  async addPCM16(chunk: Uint8Array) {
    // iOS-specific: Always try to resume before adding audio
    if (this.context.state === 'suspended') {
      console.log('[AudioStreamer] Resuming suspended context before adding PCM');
      try {
        await this.context.resume();
      } catch (e) {
        console.error('[AudioStreamer] Failed to resume context', e);
      }
    }
    
    this.isStreamComplete = false;
    this.chunksReceived++;
    
    let processingBuffer = this._processPCM16Chunk(chunk);
    while (processingBuffer.length >= this.bufferSize) {
      const buffer = processingBuffer.slice(0, this.bufferSize);
      this.audioQueue.push(buffer);
      processingBuffer = processingBuffer.slice(this.bufferSize);
    }
    if (processingBuffer.length > 0) {
      this.audioQueue.push(processingBuffer);
    }
    
    // Pre-buffer: wait for minimum chunks before starting playback to reduce stuttering
    if (!this.isPlaying && this.chunksReceived >= this.minChunksBeforePlay) {
      this.isPlaying = true;
      this.scheduledTime = this.context.currentTime + this.initialBufferTime;
      this.scheduleNextBuffer();
    }
  }

  private createAudioBuffer(audioData: Float32Array): AudioBuffer {
    const audioBuffer = this.context.createBuffer(1, audioData.length, this.sampleRate);
    audioBuffer.getChannelData(0).set(audioData);
    return audioBuffer;
  }

  private async scheduleNextBuffer() {
    // iOS-specific: Resume if suspended during playback
    if (this.context.state === 'suspended') {
      console.log('[AudioStreamer] Resuming suspended context during playback');
      try {
        await this.context.resume();
      } catch (e) {
        console.error('[AudioStreamer] Failed to resume during playback', e);
      }
    }
    
    // INCREASED schedule-ahead time from 0.2 to 0.3s for smoother playback
    const SCHEDULE_AHEAD_TIME = 0.3;
    while (this.audioQueue.length > 0 && this.scheduledTime < this.context.currentTime + SCHEDULE_AHEAD_TIME) {
      const audioData = this.audioQueue.shift()!;
      const audioBuffer = this.createAudioBuffer(audioData);
      const source = this.context.createBufferSource();
      
      // Track this source so we can stop it on disconnect
      this.activeSources.add(source);
      source.onended = () => {
        this.activeSources.delete(source);
      };
      
      if (this.audioQueue.length === 0) {
        if (this.endOfQueueAudioSource) this.endOfQueueAudioSource.onended = null;
        this.endOfQueueAudioSource = source;
        const originalOnEnded = source.onended;
        source.onended = () => {
          this.activeSources.delete(source);
          if (!this.audioQueue.length && this.endOfQueueAudioSource === source) {
            this.endOfQueueAudioSource = null;
            this.onComplete();
          }
        };
      }
      source.buffer = audioBuffer;
      source.connect(this.gainNode);
      const startTime = Math.max(this.scheduledTime, this.context.currentTime);
      source.start(startTime);
      this.scheduledTime = startTime + audioBuffer.duration;
    }
    if (this.audioQueue.length === 0) {
      if (this.isStreamComplete) {
        this.isPlaying = false;
        if (this.checkInterval) { clearInterval(this.checkInterval); this.checkInterval = null; }
      } else {
        if (!this.checkInterval) {
          this.checkInterval = window.setInterval(() => {
            if (this.audioQueue.length > 0) this.scheduleNextBuffer();
          }, 100) as unknown as number;
        }
      }
    } else {
      const nextCheckTime = (this.scheduledTime - this.context.currentTime) * 1000;
      setTimeout(() => this.scheduleNextBuffer(), Math.max(0, nextCheckTime - 50));
    }
  }

  stop() {
    console.log('[AudioStreamer] STOP called - immediately silencing all audio');
    
    this.isPlaying = false;
    this.isStreamComplete = true;
    this.audioQueue = [];
    this.chunksReceived = 0; // Reset chunk counter
    this.scheduledTime = this.context.currentTime;
    
    // Clear intervals
    if (this.checkInterval) { 
      clearInterval(this.checkInterval); 
      this.checkInterval = null; 
    }
    if (this.iosKeepAliveInterval) { 
      clearInterval(this.iosKeepAliveInterval); 
      this.iosKeepAliveInterval = null; 
    }
    
    // CRITICAL: Immediately mute (no fade) - this is an emergency stop
    this.gainNode.gain.setValueAtTime(0, this.context.currentTime);
    
    // CRITICAL: Stop ALL scheduled/playing audio sources immediately
    for (const source of this.activeSources) {
      try {
        source.stop(0); // Stop immediately
        source.disconnect();
      } catch (e) {
        // Source may already be stopped - ignore
      }
    }
    this.activeSources.clear();
    
    // Clear end-of-queue reference
    this.endOfQueueAudioSource = null;
    
    // Disconnect and recreate gain node
    try {
      this.gainNode.disconnect();
    } catch (e) {
      // Already disconnected
    }
    this.gainNode = this.context.createGain();
    this.gainNode.connect(this.context.destination);
    
    console.log('[AudioStreamer] STOP complete - all audio silenced');
  }

  async resume() {
    if (this.context.state === "suspended") await this.context.resume();
    this.isStreamComplete = false;
    this.scheduledTime = this.context.currentTime + this.initialBufferTime;
    this.gainNode.gain.setValueAtTime(1, this.context.currentTime);
    
    // Restart iOS keep-alive if needed
    if (isIOSBrowser() && !this.iosKeepAliveInterval) {
      this.startIOSKeepAlive();
    }
  }

  /**
   * Pre-warm the AudioContext to prevent choppy first audio.
   * Call this immediately after connection established, BEFORE greeting.
   * Plays a tiny silent buffer to "wake up" the audio pipeline.
   */
  async warmUp() {
    if (this.isWarmedUp) return;
    
    console.log('[AudioStreamer] Warming up AudioContext for greeting...');
    
    // Resume if suspended
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }
    
    // Play a tiny silent buffer to prime the audio pipeline
    // This prevents the "first audio chunk stutter" on greetings
    const silentBuffer = this.context.createBuffer(1, 1024, this.sampleRate);
    const source = this.context.createBufferSource();
    source.buffer = silentBuffer;
    source.connect(this.gainNode);
    source.start();
    
    this.isWarmedUp = true;
    console.log('[AudioStreamer] Warm-up complete - ready for greeting');
  }

  complete() { this.isStreamComplete = true; this.onComplete(); }
}
