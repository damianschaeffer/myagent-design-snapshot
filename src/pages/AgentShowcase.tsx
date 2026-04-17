import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Brain, Sparkles, MessageSquare, TrendingUp, ThumbsUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { KnowledgeScoreGauge } from "@/components/analytics/KnowledgeScoreGauge";
import { LearningGrowthChart } from "@/components/analytics/LearningGrowthChart";
import { CategoryDonutChart } from "@/components/analytics/CategoryDonutChart";
import { useKnowledgeMetrics, useCallAnalytics, useLearningTrends } from "@/hooks/useAnalyticsDashboard";

export default function AgentShowcase() {
  const { agentId } = useParams();

  const { data: agent, isLoading: agentLoading } = useQuery({
    queryKey: ["agent", agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .eq("id", agentId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!agentId,
  });

  const filters = {
    dateRange: '30d' as const,
    agentId: agentId || undefined,
    category: 'all' as const,
    status: 'all' as const,
  };

  const { data: knowledgeMetrics, isLoading: metricsLoading } = useKnowledgeMetrics(filters);
  const { data: callAnalytics, isLoading: callsLoading } = useCallAnalytics(filters);
  const { data: learningTrends } = useLearningTrends(filters);

  const isLoading = agentLoading || metricsLoading || callsLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-background/80 flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-background/80 flex items-center justify-center">
        <div className="text-muted-foreground">Agent not found</div>
      </div>
    );
  }

  const primaryColor = agent.primary_color || "#8B5CF6";
  const totalKnowledge = knowledgeMetrics?.approvedEntries || 0;
  const totalCalls = callAnalytics?.totalCalls || 0;
  const successRate = callAnalytics?.outcomes && callAnalytics.outcomes.length > 0
    ? Math.round((callAnalytics.outcomes.find(o => o.outcome === 'booked')?.count || 0) / totalCalls * 100) 
    : 0;

  return (
    <div 
      className="min-h-screen"
      style={{
        background: `linear-gradient(135deg, ${primaryColor}10 0%, transparent 50%, ${primaryColor}05 100%)`,
      }}
    >
      {/* Hero Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden"
      >
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            background: `radial-gradient(circle at 50% 0%, ${primaryColor}40, transparent 70%)`,
          }}
        />
        <div className="relative max-w-6xl mx-auto px-6 py-12 text-center">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-4 mb-6"
          >
            <Avatar 
              className="h-24 w-24 border-4 shadow-xl"
              style={{ borderColor: primaryColor }}
            >
              <AvatarImage src={agent.avatar_url} alt={agent.name} />
              <AvatarFallback style={{ backgroundColor: primaryColor }} className="text-white text-2xl font-bold">
                {agent.name?.charAt(0)}
              </AvatarFallback>
            </Avatar>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3"
          >
            <span style={{ color: primaryColor }}>{agent.name}</span>
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-xl text-muted-foreground mb-4"
          >
            {agent.role}
          </motion.p>

          {agent.personality_traits && agent.personality_traits.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap justify-center gap-2 mb-6"
            >
              {agent.personality_traits.slice(0, 5).map((trait: string) => (
                <Badge 
                  key={trait} 
                  variant="secondary"
                  className="px-3 py-1"
                  style={{ 
                    backgroundColor: `${primaryColor}20`,
                    color: primaryColor,
                    borderColor: `${primaryColor}40`,
                  }}
                >
                  {trait}
                </Badge>
              ))}
            </motion.div>
          )}

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-lg font-medium"
            style={{ color: primaryColor }}
          >
            <Sparkles className="inline-block h-5 w-5 mr-2" />
            This agent has learned <span className="font-bold">{totalKnowledge}</span> insights from <span className="font-bold">{totalCalls}</span> conversations
          </motion.p>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 pb-16">
        {/* Knowledge Intelligence Score - Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="mb-8"
        >
          <Card 
            className="p-8 text-center relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${primaryColor}08, transparent)`,
              borderColor: `${primaryColor}30`,
            }}
          >
            <div 
              className="absolute top-0 right-0 w-64 h-64 opacity-10"
              style={{
                background: `radial-gradient(circle, ${primaryColor}, transparent 70%)`,
              }}
            />
            <div className="relative">
              <div className="flex items-center justify-center gap-3 mb-4">
                <Brain className="h-8 w-8" style={{ color: primaryColor }} />
                <h2 className="text-2xl font-bold">Knowledge Intelligence Score</h2>
              </div>
              <div className="max-w-md mx-auto">
                <KnowledgeScoreGauge 
                  score={knowledgeMetrics?.knowledgeScore || 0}
                />
              </div>
              <p className="text-muted-foreground mt-4">
                Based on {totalKnowledge} approved knowledge entries across {knowledgeMetrics?.categoryBreakdown?.length || 0} categories
              </p>
            </div>
          </Card>
        </motion.div>

        {/* Stats Row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          <Card className="p-4 text-center" style={{ borderColor: `${primaryColor}30` }}>
            <Brain className="h-6 w-6 mx-auto mb-2" style={{ color: primaryColor }} />
            <div className="text-2xl font-bold">{totalKnowledge}</div>
            <div className="text-xs text-muted-foreground">Knowledge Entries</div>
          </Card>
          <Card className="p-4 text-center" style={{ borderColor: `${primaryColor}30` }}>
            <MessageSquare className="h-6 w-6 mx-auto mb-2" style={{ color: primaryColor }} />
            <div className="text-2xl font-bold">{totalCalls}</div>
            <div className="text-xs text-muted-foreground">Calls Analyzed</div>
          </Card>
          <Card className="p-4 text-center" style={{ borderColor: `${primaryColor}30` }}>
            <TrendingUp className="h-6 w-6 mx-auto mb-2" style={{ color: primaryColor }} />
            <div className="text-2xl font-bold">{successRate}%</div>
            <div className="text-xs text-muted-foreground">Booking Rate</div>
          </Card>
          <Card className="p-4 text-center" style={{ borderColor: `${primaryColor}30` }}>
            <ThumbsUp className="h-6 w-6 mx-auto mb-2" style={{ color: primaryColor }} />
            <div className="text-2xl font-bold">{Math.round(knowledgeMetrics?.approvalRate || 0)}%</div>
            <div className="text-xs text-muted-foreground">Approval Rate</div>
          </Card>
        </motion.div>

        {/* Charts Row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="grid md:grid-cols-2 gap-6 mb-8"
        >
          <Card className="p-6" style={{ borderColor: `${primaryColor}30` }}>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5" style={{ color: primaryColor }} />
              Learning Growth
            </h3>
            <LearningGrowthChart data={learningTrends || []} />
          </Card>
          <Card className="p-6" style={{ borderColor: `${primaryColor}30` }}>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Brain className="h-5 w-5" style={{ color: primaryColor }} />
              Knowledge Categories
            </h3>
            <CategoryDonutChart data={knowledgeMetrics?.categoryBreakdown || []} />
          </Card>
        </motion.div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="text-center"
        >
          <Card 
            className="p-8"
            style={{
              background: `linear-gradient(135deg, ${primaryColor}15, ${primaryColor}05)`,
              borderColor: primaryColor,
            }}
          >
            <h3 className="text-2xl font-bold mb-2">Ready to Experience {agent.name}?</h3>
            <p className="text-muted-foreground mb-6">
              See how this intelligent AI agent can transform your customer interactions
            </p>
            <Button 
              size="lg"
              className="text-white font-semibold px-8"
              style={{ backgroundColor: primaryColor }}
              onClick={() => window.location.href = `/chat/${agentId}`}
            >
              <Sparkles className="mr-2 h-5 w-5" />
              Request a Demo
            </Button>
          </Card>
        </motion.div>

        {/* Footer */}
        <div className="text-center mt-12 text-sm text-muted-foreground">
          Powered by <span style={{ color: primaryColor }} className="font-semibold">Quantum AI</span>
        </div>
      </div>
    </div>
  );
}
