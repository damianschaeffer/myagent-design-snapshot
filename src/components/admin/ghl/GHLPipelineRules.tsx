import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Loader2, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface GHLPipelineRulesProps {
  agentId: string;
  integration: any;
}

interface PipelineRule {
  id: string;
  conditions: { field: string; operator: string; value: string }[];
  actions: { type: string; pipelineId: string; stageId: string }[];
}

const CONDITION_FIELDS = [
  { id: 'outcome', name: 'Call Outcome' },
  { id: 'sentiment', name: 'Sentiment' },
];

const OUTCOME_VALUES = [
  { id: 'booked', name: 'Booked' },
  { id: 'callback', name: 'Callback Scheduled' },
  { id: 'not_interested', name: 'Not Interested' },
  { id: 'info_only', name: 'Info Only' },
  { id: 'transferred', name: 'Transferred' },
  { id: 'voicemail', name: 'Voicemail' },
];

const SENTIMENT_VALUES = [
  { id: 'positive', name: 'Positive' },
  { id: 'neutral', name: 'Neutral' },
  { id: 'negative', name: 'Negative' },
];

export default function GHLPipelineRules({ agentId, integration }: GHLPipelineRulesProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [rules, setRules] = useState<PipelineRule[]>(
    integration?.pipeline_stage_rules || []
  );
  const [defaultPipelineId, setDefaultPipelineId] = useState(
    integration?.default_pipeline_id || ""
  );

  // Fetch pipelines from GHL
  const { data: pipelines, isLoading: loadingPipelines } = useQuery({
    queryKey: ["ghl-pipelines", agentId],
    queryFn: async () => {
      if (!integration?.api_key || !integration?.location_id) return [];
      
      const { data, error } = await supabase.functions.invoke("fetch-ghl-pipelines", {
        body: { apiKey: integration.api_key, locationId: integration.location_id },
      });
      if (error) throw error;
      return data.pipelines || [];
    },
    enabled: !!integration?.api_key && !!integration?.location_id,
  });

  const saveRulesMutation = useMutation({
    mutationFn: async () => {
      if (!integration?.id) throw new Error("Integration not configured");
      
      const { error } = await supabase
        .from("ghl_integrations")
        .update({ 
          pipeline_stage_rules: rules as any,
          default_pipeline_id: defaultPipelineId 
        })
        .eq("id", integration.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ghl-integration", agentId] });
      toast({
        title: "Rules Saved",
        description: "Pipeline automation rules have been updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error Saving",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addRule = () => {
    setRules([
      ...rules,
      {
        id: crypto.randomUUID(),
        conditions: [{ field: 'outcome', operator: 'equals', value: '' }],
        actions: [{ type: 'set_pipeline_stage', pipelineId: '', stageId: '' }],
      },
    ]);
  };

  const removeRule = (ruleId: string) => {
    setRules(rules.filter(r => r.id !== ruleId));
  };

  const updateRuleCondition = (ruleId: string, conditionIndex: number, updates: Partial<PipelineRule['conditions'][0]>) => {
    setRules(rules.map(rule => {
      if (rule.id !== ruleId) return rule;
      const newConditions = [...rule.conditions];
      newConditions[conditionIndex] = { ...newConditions[conditionIndex], ...updates };
      return { ...rule, conditions: newConditions };
    }));
  };

  const updateRuleAction = (ruleId: string, actionIndex: number, updates: Partial<PipelineRule['actions'][0]>) => {
    setRules(rules.map(rule => {
      if (rule.id !== ruleId) return rule;
      const newActions = [...rule.actions];
      newActions[actionIndex] = { ...newActions[actionIndex], ...updates };
      return { ...rule, actions: newActions };
    }));
  };

  const getStagesForPipeline = (pipelineId: string) => {
    const pipeline = pipelines?.find((p: any) => p.id === pipelineId);
    return pipeline?.stages || [];
  };

  if (!integration?.api_key) {
    return (
      <Card className="p-6">
        <div className="text-center py-8 text-muted-foreground">
          Please configure your GHL connection first
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Pipeline Automation</h2>
          <p className="text-sm text-muted-foreground">
            Automatically move contacts to pipeline stages based on call outcomes
          </p>
        </div>
        <Button variant="outline" onClick={addRule}>
          <Plus className="h-4 w-4 mr-2" />
          Add Rule
        </Button>
      </div>

      {/* Default Pipeline */}
      <div className="space-y-2 p-4 bg-muted/30 rounded-lg">
        <Label>Default Pipeline</Label>
        <Select
          value={defaultPipelineId}
          onValueChange={setDefaultPipelineId}
        >
          <SelectTrigger className="w-full max-w-xs">
            <SelectValue placeholder="Select default pipeline" />
          </SelectTrigger>
          <SelectContent>
            {loadingPipelines ? (
              <SelectItem value="loading" disabled>Loading...</SelectItem>
            ) : (
              pipelines?.map((pipeline: any) => (
                <SelectItem key={pipeline.id} value={pipeline.id}>
                  {pipeline.name}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>

      {/* Rules */}
      {rules.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
          <GitBranch className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>No automation rules configured</p>
          <p className="text-xs">Click "Add Rule" to create your first automation</p>
        </div>
      ) : (
        <div className="space-y-4">
          {rules.map((rule, index) => (
            <div key={rule.id} className="p-4 border rounded-lg space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Rule {index + 1}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeRule(rule.id)}
                  className="h-8 w-8 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Condition */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-muted-foreground">IF</span>
                <Select
                  value={rule.conditions[0]?.field || ''}
                  onValueChange={(value) => updateRuleCondition(rule.id, 0, { field: value })}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Select field" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDITION_FIELDS.map((field) => (
                      <SelectItem key={field.id} value={field.id}>{field.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-sm">=</span>
                <Select
                  value={rule.conditions[0]?.value || ''}
                  onValueChange={(value) => updateRuleCondition(rule.id, 0, { value })}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Select value" />
                  </SelectTrigger>
                  <SelectContent>
                    {(rule.conditions[0]?.field === 'sentiment' ? SENTIMENT_VALUES : OUTCOME_VALUES).map((v) => (
                      <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Action */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-muted-foreground">THEN</span>
                <span className="text-sm">Move to</span>
                <Select
                  value={rule.actions[0]?.pipelineId || ''}
                  onValueChange={(value) => updateRuleAction(rule.id, 0, { pipelineId: value, stageId: '' })}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Pipeline" />
                  </SelectTrigger>
                  <SelectContent>
                    {pipelines?.map((pipeline: any) => (
                      <SelectItem key={pipeline.id} value={pipeline.id}>{pipeline.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-sm">→</span>
                <Select
                  value={rule.actions[0]?.stageId || ''}
                  onValueChange={(value) => updateRuleAction(rule.id, 0, { stageId: value })}
                  disabled={!rule.actions[0]?.pipelineId}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select stage" />
                  </SelectTrigger>
                  <SelectContent>
                    {getStagesForPipeline(rule.actions[0]?.pipelineId).map((stage: any) => (
                      <SelectItem key={stage.id} value={stage.id}>{stage.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button
          onClick={() => saveRulesMutation.mutate()}
          disabled={saveRulesMutation.isPending}
        >
          {saveRulesMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Rules"
          )}
        </Button>
      </div>
    </Card>
  );
}
