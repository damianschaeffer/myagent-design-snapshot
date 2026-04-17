import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart3, Brain, Clock, CheckCircle, TrendingUp, Filter, Download, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useKnowledgeMetrics, useCallAnalytics, useLearningTrends, useAgentsList, type AnalyticsFilters, type DateRange, type CategoryFilter } from '@/hooks/useAnalyticsDashboard';
import { KnowledgeScoreGauge } from '@/components/analytics/KnowledgeScoreGauge';
import { LearningGrowthChart } from '@/components/analytics/LearningGrowthChart';
import { CategoryDonutChart } from '@/components/analytics/CategoryDonutChart';
import { ConfidenceDistributionChart } from '@/components/analytics/ConfidenceDistributionChart';
import { CallOutcomesChart } from '@/components/analytics/CallOutcomesChart';
import { SentimentGauge } from '@/components/analytics/SentimentGauge';
import { TopicsWordCloud } from '@/components/analytics/TopicsWordCloud';
import { StatCard } from '@/components/analytics/StatCard';
import { CategoryPerformanceTable } from '@/components/analytics/CategoryPerformanceTable';
import { RecentLearningFeed } from '@/components/analytics/RecentLearningFeed';

export default function AnalyticsDashboard() {
  const { agentId } = useParams();
  const [filters, setFilters] = useState<AnalyticsFilters>({
    dateRange: '30d',
    agentId: agentId || 'all',
    category: 'all',
    status: 'all'
  });

  const { data: agents } = useAgentsList();
  const { data: knowledgeMetrics, isLoading: loadingKnowledge, refetch: refetchKnowledge } = useKnowledgeMetrics(filters);
  const { data: callMetrics, isLoading: loadingCalls, refetch: refetchCalls } = useCallAnalytics(filters);
  const { data: trends, isLoading: loadingTrends, refetch: refetchTrends } = useLearningTrends(filters);

  const isLoading = loadingKnowledge || loadingCalls || loadingTrends;

  const handleRefresh = () => {
    refetchKnowledge();
    refetchCalls();
    refetchTrends();
  };

  const selectedAgent = agents?.find(a => a.id === filters.agentId);

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 lg:p-8">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Brain className="w-8 h-8 text-primary" />
            Agent Intelligence Analytics
          </h1>
          <p className="text-muted-foreground mt-1">
            {selectedAgent ? `Insights for ${selectedAgent.name}` : 'All agents overview'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-1" />
            Export
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex flex-wrap gap-3 mb-8 p-4 bg-card border border-border rounded-xl"
      >
        <Select value={filters.dateRange} onValueChange={(v) => setFilters(f => ({ ...f, dateRange: v as DateRange }))}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>

        {!agentId && (
          <Select value={filters.agentId || 'all'} onValueChange={(v) => setFilters(f => ({ ...f, agentId: v }))}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select agent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Agents</SelectItem>
              {agents?.map(agent => (
                <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={filters.category} onValueChange={(v) => setFilters(f => ({ ...f, category: v as CategoryFilter }))}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="faq">FAQ</SelectItem>
            <SelectItem value="product">Product/Service</SelectItem>
            <SelectItem value="process">Booking/Process</SelectItem>
            <SelectItem value="objection">Objections</SelectItem>
            <SelectItem value="preference">Preferences</SelectItem>
          </SelectContent>
        </Select>

        <Button variant="ghost" size="sm" onClick={() => setFilters(f => ({ ...f, category: 'all', status: 'all' }))}>
          Reset Filters
        </Button>
      </motion.div>

      {/* SECTION A: Hero Stats */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8"
      >
        {/* Knowledge Score */}
        <div className="bg-card border border-border rounded-xl p-6 flex flex-col items-center justify-center">
          {loadingKnowledge ? (
            <Skeleton className="w-48 h-48 rounded-full" />
          ) : (
            <KnowledgeScoreGauge score={knowledgeMetrics?.knowledgeScore || 0} />
          )}
        </div>

        {/* Learning Growth Chart */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6">
          {loadingTrends ? (
            <Skeleton className="w-full h-[300px]" />
          ) : (
            <LearningGrowthChart data={trends || []} />
          )}
        </div>
      </motion.div>

      {/* Quick Stats */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
      >
        <StatCard
          title="Total Knowledge"
          value={knowledgeMetrics?.approvedEntries || 0}
          icon={Brain}
          trend={knowledgeMetrics?.learningVelocity}
          trendLabel="vs last week"
          color="#8b5cf6"
        />
        <StatCard
          title="Approval Rate"
          value={`${(knowledgeMetrics?.approvalRate || 0).toFixed(0)}`}
          suffix="%"
          icon={CheckCircle}
          color="#10b981"
        />
        <StatCard
          title="Calls Analyzed"
          value={callMetrics?.totalCalls || 0}
          icon={BarChart3}
          color="#06b6d4"
        />
        <StatCard
          title="Avg Duration"
          value={callMetrics?.avgDuration ? `${Math.floor(callMetrics.avgDuration / 60)}:${String(Math.floor(callMetrics.avgDuration % 60)).padStart(2, '0')}` : '0:00'}
          icon={Clock}
          color="#f59e0b"
          animate={false}
        />
      </motion.div>

      {/* SECTION B: Knowledge Performance */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8"
      >
        <div className="bg-card border border-border rounded-xl p-6 relative">
          {loadingKnowledge ? (
            <Skeleton className="w-full h-[300px]" />
          ) : (
            <CategoryDonutChart 
              data={knowledgeMetrics?.categoryBreakdown || []}
              onCategoryClick={(cat) => setFilters(f => ({ ...f, category: cat as CategoryFilter }))}
            />
          )}
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          {loadingKnowledge ? (
            <Skeleton className="w-full h-[300px]" />
          ) : (
            <ConfidenceDistributionChart data={knowledgeMetrics?.confidenceDistribution || { high: { approved: 0, rejected: 0, pending: 0 }, medium: { approved: 0, rejected: 0, pending: 0 }, low: { approved: 0, rejected: 0, pending: 0 } }} />
          )}
        </div>
      </motion.div>

      {/* Category Table & Recent Activity */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8"
      >
        <div className="bg-card border border-border rounded-xl p-6">
          {loadingKnowledge ? (
            <Skeleton className="w-full h-[300px]" />
          ) : (
            <CategoryPerformanceTable 
              data={knowledgeMetrics?.categoryBreakdown || []}
              onCategoryClick={(cat) => setFilters(f => ({ ...f, category: cat as CategoryFilter }))}
            />
          )}
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          {loadingKnowledge ? (
            <Skeleton className="w-full h-[300px]" />
          ) : (
            <RecentLearningFeed suggestions={knowledgeMetrics?.recentSuggestions || []} />
          )}
        </div>
      </motion.div>

      {/* SECTION C: Call Performance */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8"
      >
        <div className="bg-card border border-border rounded-xl p-6">
          {loadingCalls ? (
            <Skeleton className="w-full h-[250px]" />
          ) : (
            <CallOutcomesChart data={callMetrics?.outcomes || []} />
          )}
        </div>

        <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-center">
          {loadingCalls ? (
            <Skeleton className="w-40 h-40 rounded-full" />
          ) : (
            <SentimentGauge data={callMetrics?.sentiment || { positive: 0, neutral: 0, negative: 0, avgScore: 0 }} />
          )}
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          {loadingCalls ? (
            <Skeleton className="w-full h-[250px]" />
          ) : (
            <TopicsWordCloud topics={callMetrics?.topicsDiscussed || []} />
          )}
        </div>
      </motion.div>
    </div>
  );
}
