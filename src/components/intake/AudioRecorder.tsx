import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Mic, Square, Upload, Loader2, Play, Pause, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface AudioRecorderProps {
  clientProfileId: string;
  onUploadComplete?: () => void;
}

export function AudioRecorder({ clientProfileId, onUploadComplete }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      toast.error('Could not access microphone. Please check permissions.');
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [isRecording]);

  const togglePlayback = useCallback(() => {
    if (!audioRef.current || !audioUrl) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying, audioUrl]);

  const discardRecording = useCallback(() => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
  }, [audioUrl]);

  const uploadRecording = useCallback(async () => {
    if (!audioBlob || !clientProfileId) return;

    setIsUploading(true);
    try {
      const fileName = `${clientProfileId}/${Date.now()}-audio-note.webm`;
      
      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('client-intake-docs')
        .upload(fileName, audioBlob, { contentType: 'audio/webm' });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('client-intake-docs')
        .getPublicUrl(fileName);

      // Create document record
      const { error: docError } = await supabase
        .from('client_intake_documents')
        .insert({
          client_profile_id: clientProfileId,
          file_name: `Audio Note - ${new Date().toLocaleString()}`,
          file_type: 'audio/webm',
          file_url: urlData.publicUrl,
          file_size: audioBlob.size,
          extraction_status: 'pending',
        });

      if (docError) throw docError;

      toast.success('Audio note uploaded successfully!');
      discardRecording();
      onUploadComplete?.();
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('Failed to upload audio note');
    } finally {
      setIsUploading(false);
    }
  }, [audioBlob, clientProfileId, discardRecording, onUploadComplete]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="border-dashed">
      <CardContent className="pt-6">
        <div className="flex flex-col items-center gap-4">
          {!audioBlob ? (
            <>
              <div className="text-center mb-2">
                <h4 className="font-medium">Record an Audio Note</h4>
                <p className="text-sm text-muted-foreground">
                  Tell us about your business in your own words
                </p>
              </div>
              
              {isRecording ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    <div className="absolute inset-0 bg-destructive/20 rounded-full animate-ping" />
                    <Button
                      size="lg"
                      variant="destructive"
                      className="h-16 w-16 rounded-full relative"
                      onClick={stopRecording}
                    >
                      <Square className="h-6 w-6" />
                    </Button>
                  </div>
                  <p className="text-lg font-mono">{formatTime(recordingTime)}</p>
                  <p className="text-sm text-muted-foreground">Recording... Click to stop</p>
                </div>
              ) : (
                <Button
                  size="lg"
                  variant="outline"
                  className="h-16 w-16 rounded-full"
                  onClick={startRecording}
                >
                  <Mic className="h-6 w-6" />
                </Button>
              )}
            </>
          ) : (
            <div className="w-full space-y-4">
              <audio
                ref={audioRef}
                src={audioUrl || undefined}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
              
              <div className="flex items-center justify-center gap-3">
                <Button
                  size="icon"
                  variant="outline"
                  onClick={togglePlayback}
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                <span className="text-sm font-mono">{formatTime(recordingTime)}</span>
              </div>
              
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={discardRecording}
                  disabled={isUploading}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Discard
                </Button>
                <Button
                  size="sm"
                  onClick={uploadRecording}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  Save Note
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
