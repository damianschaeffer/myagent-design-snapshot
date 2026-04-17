import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface TranscriptEntry {
  id: string;
  speaker: 'caller' | 'agent';
  text: string;
  timestamp_ms: number;
}

export interface TestRunState {
  status: 'ringing' | 'in_progress' | 'grading' | 'complete' | 'failed' | 'loading';
  fields_captured: number;
  fields_total: number;
  completion_rate: number;
  quality_score: number | null;
  naturalness_score: number | null;
  conversion_score: number | null;
  total_duration_seconds: number | null;
  created_at: string | null;
}

export interface CapturedFields {
  [field_key: string]: unknown;
}

export function useTestCallRealtime(runId: string | undefined) {
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [testRun, setTestRun] = useState<TestRunState>({
    status: 'loading',
    fields_captured: 0,
    fields_total: 0,
    completion_rate: 0,
    quality_score: null,
    naturalness_score: null,
    conversion_score: null,
    total_duration_seconds: null,
    created_at: null,
  });
  const [capturedFields, setCapturedFields] = useState<CapturedFields>({});
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!runId) return;

    // Initial fetch — load existing data (for late-joiners or page refresh)
    const fetchInitial = async () => {
      // Fetch test run state
      const { data: run } = await supabase
        .from('call_test_runs')
        .select('*')
        .eq('id', runId)
        .single();

      if (run) {
        setTestRun({
          status: run.status || 'complete',
          fields_captured: run.fields_captured || 0,
          fields_total: run.fields_total || 0,
          completion_rate: run.completion_rate || 0,
          quality_score: run.quality_score,
          naturalness_score: run.naturalness_score,
          conversion_score: run.conversion_score,
          total_duration_seconds: run.total_duration_seconds,
          created_at: run.created_at,
        });
      } else {
        // Run not found — invalid or deleted runId
        setTestRun(prev => ({ ...prev, status: 'failed' }));
      }

      // Fetch existing transcript entries
      const { data: entries } = await supabase
        .from('test_call_transcripts')
        .select('*')
        .eq('test_run_id', runId)
        .order('timestamp_ms', { ascending: true });

      if (entries?.length) {
        setTranscript(entries.map((e: any) => ({
          id: e.id,
          speaker: e.speaker,
          text: e.text,
          timestamp_ms: e.timestamp_ms,
        })));
      }

      // Fetch captured fields from calls table
      if (run?.call_id) {
        const { data: call } = await supabase
          .from('calls')
          .select('captured_data')
          .eq('id', run.call_id)
          .single();
        if (call?.captured_data) {
          setCapturedFields(call.captured_data);
        }
      }
    };

    fetchInitial();

    // Subscribe to Realtime channels
    const channel = supabase
      .channel(`test-call-${runId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'test_call_transcripts',
        filter: `test_run_id=eq.${runId}`,
      }, (payload) => {
        const entry = payload.new as any;
        setTranscript(prev => {
          // Deduplicate by id
          if (prev.some(t => t.id === entry.id)) return prev;
          return [...prev, {
            id: entry.id,
            speaker: entry.speaker,
            text: entry.text,
            timestamp_ms: entry.timestamp_ms,
          }];
        });
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'call_test_runs',
        filter: `id=eq.${runId}`,
      }, (payload) => {
        const run = payload.new as any;
        setTestRun(prev => ({
          ...prev,
          status: run.status || prev.status,
          fields_captured: run.fields_captured ?? prev.fields_captured,
          fields_total: run.fields_total ?? prev.fields_total,
          completion_rate: run.completion_rate ?? prev.completion_rate,
          quality_score: run.quality_score ?? prev.quality_score,
          naturalness_score: run.naturalness_score ?? prev.naturalness_score,
          conversion_score: run.conversion_score ?? prev.conversion_score,
          total_duration_seconds: run.total_duration_seconds ?? prev.total_duration_seconds,
        }));
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'calls',
        filter: `test_run_id=eq.${runId}`,
      }, (payload) => {
        const call = payload.new as any;
        if (call.captured_data) {
          setCapturedFields(call.captured_data);
        }
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [runId]);

  return { transcript, testRun, capturedFields };
}
