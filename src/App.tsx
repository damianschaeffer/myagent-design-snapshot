import { lazy, Suspense, useState, useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import CRMLayout from "@/components/crm/CRMLayout";
import Index from "@/pages/Index";
import NotFound from "@/pages/NotFound";
import StickyFooterCTA from "@/components/StickyFooterCTA";
import { TrialSignupModal } from "@/components/TrialSignupModal";

// Lazy-loaded pages
const Chat = lazy(() => import("@/pages/ChatInterface"));
const Solutions = lazy(() => import("@/pages/Solutions"));
const SolutionsShowcase = lazy(() => import("@/pages/SolutionsShowcase"));
const CallHandling = lazy(() => import("@/pages/CallHandling"));
const About = lazy(() => import("@/pages/About"));
const Contact = lazy(() => import("@/pages/Contact"));
const Partners = lazy(() => import("@/pages/Partners"));
const Services = lazy(() => import("@/pages/Services"));
const Auth = lazy(() => import("@/pages/Auth"));
const Install = lazy(() => import("@/pages/Install"));
const Configurator = lazy(() => import("@/pages/Configurator"));
const AgentShowcase = lazy(() => import("@/pages/AgentShowcase"));
const VoiceTest = lazy(() => import("@/pages/VoiceTest"));
const Welcome = lazy(() => import("@/pages/Welcome"));
const StartSignup = lazy(() => import("@/pages/StartSignup"));
const ClientIntake = lazy(() => import("@/pages/ClientIntake"));
const ResetPwa = lazy(() => import("@/pages/ResetPwa"));
const Pricing = lazy(() => import("@/pages/Pricing"));
const ClientPanel = lazy(() => import("@/pages/ClientPanel"));

const Onboarding = lazy(() => import("@/pages/Onboarding"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const FAQ = lazy(() => import("@/pages/FAQ"));
const OurPromise = lazy(() => import("@/pages/OurPromise"));
const Terms = lazy(() => import("@/pages/Terms"));
const NewClientDashboard = lazy(() => import("@/pages/NewClientDashboard"));
const FieldMapper = lazy(() => import("@/pages/FieldMapper"));
const CurrentMapping = lazy(() => import("@/pages/CurrentMapping"));
const LogoStyleDemo = lazy(() => import("@/pages/LogoStyleDemo"));
const LogoExport = lazy(() => import("@/pages/LogoExport"));
const DemoEmbed = lazy(() => import("@/pages/DemoEmbed"));
const ProspectDemo = lazy(() => import("@/pages/ProspectDemo"));
const GeoReport = lazy(() => import("@/pages/GeoReport"));
const WidgetPlayer = lazy(() => import("@/pages/WidgetPlayer"));
// NOTE: Eager import (not lazy) because this page is iframed by the
// user-dashboard demo. A prior PWA service worker (now in self-destroying
// mode) can intercept chunk fetches on browsers that still have it
// registered, returning cached index.html (text/html) instead of the JS
// module. Bundling this page into the main chunk avoids the separate
// module-script fetch that the stale SW breaks.
import CallHandlingDemoEmbed from "@/pages/CallHandlingDemoEmbed";
// Eager import: business pages ARE the product — must render immediately, no lazy chunk issues
import BusinessPage from "@/pages/BusinessPage";
const PanelStyleDemo = lazy(() => import("@/pages/PanelStyleDemo"));
const BusinessTierDemo = lazy(() => import("@/pages/BusinessTierDemo"));
const MyLifeHero = lazy(() => import("@/pages/MyLifeHero"));

// Landing Lab — parallel variant experiments per myagent-saas-design.md
// Each variant cites a distinct SaaS DESIGN.md reference. Zero-touch to existing routes.
const V1Linear = lazy(() => import("@/pages/landing-lab/V1Linear"));
const V2Vercel = lazy(() => import("@/pages/landing-lab/V2Vercel"));
const V3Stripe = lazy(() => import("@/pages/landing-lab/V3Stripe"));
const V4Superhuman = lazy(() => import("@/pages/landing-lab/V4Superhuman"));
const V5Raycast = lazy(() => import("@/pages/landing-lab/V5Raycast"));
const VoiceShowcasePreview = lazy(
  () => import("@/pages/landing-lab/VoiceShowcasePreview")
);

// Admin pages
const AgentList = lazy(() => import("@/pages/admin/AgentList"));
const AgentEdit = lazy(() => import("@/pages/admin/AgentEdit"));
const AgentEmbed = lazy(() => import("@/pages/admin/AgentEmbed"));
const AnalyticsDashboard = lazy(() => import("@/pages/admin/AnalyticsDashboard"));
const KnowledgeReview = lazy(() => import("@/pages/admin/KnowledgeReview"));
const WebhookList = lazy(() => import("@/pages/admin/WebhookList"));
const ClientDelivery = lazy(() => import("@/pages/admin/ClientDelivery"));
const GHLIntegration = lazy(() => import("@/pages/admin/GHLIntegration"));
const ComposerList = lazy(() => import("@/pages/admin/ComposerList"));
const ComposerDetail = lazy(() => import("@/pages/admin/ComposerDetail"));
const PipelineAnalytics = lazy(() => import("@/pages/admin/PipelineAnalytics"));
const NotificationCenter = lazy(() => import("@/pages/admin/NotificationCenter"));
const AuditLog = lazy(() => import("@/pages/admin/AuditLog"));
const TagsAndSegments = lazy(() => import("@/pages/admin/TagsAndSegments"));
const IntegrationHealth = lazy(() => import("@/pages/admin/IntegrationHealth"));
const Escalations = lazy(() => import("@/pages/admin/Escalations"));
const SharedKnowledge = lazy(() => import("@/pages/admin/SharedKnowledge"));
const AdminTasks = lazy(() => import("@/pages/admin/Tasks"));
const CallComposer = lazy(() => import("@/pages/admin/CallComposer"));
const CallComposerDetail = lazy(() => import("@/pages/admin/CallComposerDetail"));
const TestCallObserver = lazy(() => import("@/pages/admin/TestCallObserver"));
const TestPlayback = lazy(() => import("@/pages/admin/TestPlayback"));
const TemplateInsights = lazy(() => import("@/pages/admin/TemplateInsights"));
const TemplateMarketplace = lazy(() => import("@/pages/admin/TemplateMarketplace"));
const BotToBotRiskTest = lazy(() => import("@/pages/BotToBotRiskTest"));
const VoiceTestObserver = lazy(() => import("@/pages/admin/VoiceTestObserver"));
const AdminLiveTest = lazy(() => import("@/pages/admin/AdminLiveTest"));

// CRM pages
const CRMDashboard = lazy(() => import("@/pages/crm/CRMDashboard"));
const CRMLeads = lazy(() => import("@/pages/crm/CRMLeads"));
const CRMDeals = lazy(() => import("@/pages/crm/CRMDeals"));
const CRMContacts = lazy(() => import("@/pages/crm/CRMContacts"));
const CRMContactDetail = lazy(() => import("@/pages/crm/CRMContactDetail"));
const CRMCalendar = lazy(() => import("@/pages/crm/CRMCalendar"));
const CRMCalls = lazy(() => import("@/pages/crm/CRMCalls"));
const CRMEmails = lazy(() => import("@/pages/crm/CRMEmails"));
const CRMReviews = lazy(() => import("@/pages/crm/CRMReviews"));
const CRMActivity = lazy(() => import("@/pages/crm/CRMActivity"));
const CRMReports = lazy(() => import("@/pages/crm/CRMReports"));
const CRMBilling = lazy(() => import("@/pages/crm/CRMBilling"));
const CRMSettings = lazy(() => import("@/pages/crm/CRMSettings"));

const queryClient = new QueryClient();

const Loading = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="animate-pulse text-muted-foreground">Loading…</div>
  </div>
);

/** Global trial signup modal — listens for 'open-trial-signup' custom event from any page */
const GlobalTrialModal = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('open-trial-signup', handler);
    return () => window.removeEventListener('open-trial-signup', handler);
  }, []);
  return <TrialSignupModal open={open} onOpenChange={setOpen} />;
};

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<Loading />}>
            <Routes>
              {/* Public pages */}
              <Route path="/" element={<Index />} />
              <Route path="/chat/:agentId" element={<Chat />} />
              <Route path="/solutions" element={<Solutions />} />
              <Route path="/showcase" element={<SolutionsShowcase />} />
              <Route path="/call-handling" element={<CallHandling />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/partners" element={<Partners />} />
              <Route path="/services" element={<Services />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/install" element={<Install />} />
              <Route path="/configurator" element={<Configurator />} />
              <Route path="/agent/:agentId" element={<AgentShowcase />} />
              <Route path="/demo/:slug" element={<ProspectDemo />} />
              <Route path="/site/:slug" element={<BusinessPage />} />
              <Route path="/site/:slug/:page" element={<BusinessPage />} />
              <Route path="/report/:analysisId" element={<GeoReport />} />
              <Route path="/voice-test/:agentId" element={<VoiceTest />} />
              <Route path="/welcome/:clientId" element={<Welcome />} />
              <Route path="/start/:token" element={<StartSignup />} />
              <Route path="/intake/:token" element={<ClientIntake />} />
              <Route path="/reset-pwa" element={<ResetPwa />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/client-panel" element={<ProtectedRoute><ClientPanel /></ProtectedRoute>} />
              <Route path="/guided" element={<ProtectedRoute><ClientPanel /></ProtectedRoute>} />
              
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/our-promise" element={<OurPromise />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/dashboard" element={<ProtectedRoute><NewClientDashboard /></ProtectedRoute>} />
              <Route path="/field-mapper" element={<FieldMapper />} />
              <Route path="/current-mapping" element={<CurrentMapping />} />
              <Route path="/logo-demo" element={<LogoStyleDemo />} />
              <Route path="/logo-export" element={<LogoExport />} />
              <Route path="/demo-embed" element={<DemoEmbed />} />
              <Route path="/widget-player" element={<WidgetPlayer />} />
              <Route path="/call-handling-demo-embed" element={<CallHandlingDemoEmbed />} />
              <Route path="/panel-demo" element={<PanelStyleDemo />} />
              <Route path="/business-tier-demo" element={<BusinessTierDemo />} />
              <Route path="/mylife" element={<MyLifeHero />} />

              {/* Landing Lab variants — parallel funnel experiments */}
              <Route path="/landing-lab/v1" element={<V1Linear />} />
              <Route path="/landing-lab/v2" element={<V2Vercel />} />
              <Route path="/landing-lab/v3" element={<V3Stripe />} />
              <Route path="/landing-lab/v4" element={<V4Superhuman />} />
              <Route path="/landing-lab/v5" element={<V5Raycast />} />
              <Route
                path="/landing-lab/voice-showcase-preview"
                element={<VoiceShowcasePreview />}
              />

              {/* Admin — Unified Agency Command Center */}
              <Route path="/admin" element={<ProtectedRoute requireAdmin={true}><CRMLayout /></ProtectedRoute>}>
                <Route index element={<CRMDashboard />} />
                <Route path="leads" element={<CRMLeads />} />
                <Route path="deals" element={<CRMDeals />} />
                <Route path="contacts" element={<CRMContacts />} />
                <Route path="contacts/:contactId" element={<CRMContactDetail />} />
                <Route path="calendar" element={<CRMCalendar />} />
                <Route path="calls" element={<CRMCalls />} />
                <Route path="emails" element={<CRMEmails />} />
                <Route path="reviews" element={<CRMReviews />} />
                <Route path="activity" element={<CRMActivity />} />
                <Route path="escalations" element={<Escalations />} />
                <Route path="tasks" element={<AdminTasks />} />
                <Route path="reports" element={<CRMReports />} />
                <Route path="agents" element={<AgentList />} />
                <Route path="agents/:agentId" element={<AgentEdit />} />
                <Route path="agents/:agentId/embed" element={<AgentEmbed />} />
                {/* /admin/prospects → /admin/leads — engine outputs now enrich the lead card directly */}
                <Route path="prospects" element={<Navigate to="/admin/leads" replace />} />
                <Route path="agents/:agentId/analytics" element={<AnalyticsDashboard />} />
                <Route path="agents/:agentId/ghl" element={<GHLIntegration />} />
                <Route path="knowledge" element={<KnowledgeReview />} />
                <Route path="knowledge-review" element={<KnowledgeReview />} />
                <Route path="webhooks" element={<WebhookList />} />
                <Route path="client-delivery" element={<ClientDelivery />} />
                <Route path="composer" element={<ComposerList />} />
                <Route path="composer/:id" element={<ComposerDetail />} />
                <Route path="pipeline" element={<PipelineAnalytics />} />
                <Route path="notifications" element={<NotificationCenter />} />
                <Route path="audit-log" element={<AuditLog />} />
                <Route path="tags" element={<TagsAndSegments />} />
                <Route path="integrations" element={<IntegrationHealth />} />
                <Route path="knowledge-base" element={<SharedKnowledge />} />
                <Route path="call-composer" element={<CallComposer />} />
                <Route path="call-composer/:slug" element={<CallComposerDetail />} />
                <Route path="call-composer/:slug/test/:runId" element={<TestCallObserver />} />
                <Route path="call-composer/:slug/voice-test/:scenarioId" element={<VoiceTestObserver />} />
                <Route path="call-composer/:slug/live-test" element={<AdminLiveTest />} />
                <Route path="call-composer/:slug/playback/:testRunId" element={<TestPlayback />} />
                <Route path="call-composer/:slug/insights" element={<TemplateInsights />} />
                <Route path="template-marketplace" element={<TemplateMarketplace />} />
                <Route path="bot-to-bot-test" element={<BotToBotRiskTest />} />
                <Route path="billing" element={<CRMBilling />} />
                <Route path="settings" element={<CRMSettings />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
            <StickyFooterCTA />
            <GlobalTrialModal />
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
);

export default App;
