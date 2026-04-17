import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import "@/styles/geo-report.css";

// Shape mirrors `reportRowFromAnalysis` in
// supabase/functions/generate-geo-report/index.ts.
interface ReportAnalysis {
  id: string;
  business_name: string | null;
  prospect_url: string | null;
  score_overall: number | null;
  geo_score: number | null;
  seo_score: number | null;
  projected_overall: number | null;
  projected_geo: number | null;
  projected_seo: number | null;
  score_seo: number | null;
  score_content: number | null;
  score_geo_readiness: number | null;
  score_performance: number | null;
  score_mobile: number | null;
  score_design: number | null;
  score_conversion: number | null;
  score_security: number | null;
  // Modern Site Infrastructure — headline metric for the report
  score_infrastructure: number | null;
  projected_infrastructure: number | null;
  infrastructure_checks: Record<string, boolean> | null;
  findings: Array<{ title?: string; description?: string; severity?: string; category?: string }>;
  quick_wins: Array<{ title?: string; description?: string; impact?: string; effort?: string; category?: string }>;
  created_at: string;
  updated_at: string;
}

const REPORT_API =
  "https://mpbiwfisywymkdjlwivg.supabase.co/functions/v1/generate-geo-report";

// v9 palette
const COLOR_BRAND = "#2979FF";
const COLOR_TEXT_PRIMARY = "#0f172a";
const COLOR_TEXT_SECONDARY = "#1e293b";
const COLOR_TEXT_TERTIARY = "#475569";
const COLOR_TEXT_MUTED = "#64748b";
const COLOR_RED = "#ef4444";
const COLOR_GREEN = "#10b981";

// v9 finding-card SVG icons (24x24, blue stroke)
const ICONS = {
  LOCK: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' fill='none' stroke='%232979FF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 2a4 4 0 0 0-4 4v2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-2V6a4 4 0 0 0-4-4z'/%3E%3Ccircle cx='9' cy='14' r='1' fill='%232979FF'/%3E%3Ccircle cx='15' cy='14' r='1' fill='%232979FF'/%3E%3C/svg%3E",
  SEARCH: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' fill='none' stroke='%232979FF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='8'/%3E%3Cline x1='21' y1='21' x2='16.65' y2='16.65'/%3E%3C/svg%3E",
  CHART: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' fill='none' stroke='%232979FF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cline x1='12' y1='20' x2='12' y2='10'/%3E%3Cline x1='18' y1='20' x2='18' y2='4'/%3E%3Cline x1='6' y1='20' x2='6' y2='16'/%3E%3C/svg%3E",
  DOC: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' fill='none' stroke='%232979FF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/%3E%3Cpolyline points='14 2 14 8 20 8'/%3E%3Cline x1='16' y1='13' x2='8' y2='13'/%3E%3Cline x1='16' y1='17' x2='8' y2='17'/%3E%3C/svg%3E",
  GRID: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' fill='none' stroke='%232979FF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='3' width='18' height='18' rx='2' ry='2'/%3E%3Cline x1='3' y1='9' x2='21' y2='9'/%3E%3Cline x1='9' y1='21' x2='9' y2='9'/%3E%3C/svg%3E",
  CODE: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' fill='none' stroke='%232979FF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='16 18 22 12 16 6'/%3E%3Cpolyline points='8 6 2 12 8 18'/%3E%3C/svg%3E",
  MSG: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' fill='none' stroke='%232979FF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'/%3E%3C/svg%3E",
};

// Rotate through v9 icon set — findings aren't typed per-icon in the analyzer
const FINDING_ICON_CYCLE = [ICONS.LOCK, ICONS.SEARCH, ICONS.CHART, ICONS.DOC, ICONS.GRID, ICONS.CODE, ICONS.MSG];

function formatDate(iso: string | null | undefined): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function DimensionRow({ label, score }: { label: string; score: number | null | undefined }) {
  const s = score == null ? 0 : Math.round(Number(score));
  return (
    <tr>
      <td className="dim-label">{label}</td>
      <td className="dim-score">{s}%</td>
    </tr>
  );
}

// v9-style finding card: white bg, blue-left border, icon, bold title, desc
function FindingCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="v9-card">
      <div className="v9-card-icon">
        <img src={icon} alt="" width={24} height={24} />
      </div>
      <div className="v9-card-body">
        <strong>{title}</strong>
        <div>{description}</div>
      </div>
    </div>
  );
}

export default function GeoReport() {
  const { analysisId } = useParams<{ analysisId: string }>();
  const [analysis, setAnalysis] = useState<ReportAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!analysisId) {
      setError("Missing analysis id");
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch(`${REPORT_API}?analysis_id=${encodeURIComponent(analysisId)}`);
        const data = await res.json();
        if (!res.ok || !data?.success) {
          setError(data?.error || `Request failed (${res.status})`);
          setLoading(false);
          return;
        }
        setAnalysis(data.analysis as ReportAnalysis);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      }
    })();
  }, [analysisId]);

  useEffect(() => {
    if (analysis?.business_name) {
      document.title = `${analysis.business_name} — Website Intelligence Report`;
    }
  }, [analysis?.business_name]);

  // Force light theme on report — app shell is dark via next-themes; a
  // formal intelligence report must be print-friendly. Restore on unmount.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlClass = html.className;
    const prevBodyBg = body.style.background;
    html.classList.remove("dark");
    html.classList.add("light");
    body.style.background = "#ffffff";
    return () => {
      html.className = prevHtmlClass;
      body.style.background = prevBodyBg;
    };
  }, []);

  if (loading) {
    return <div className="geo-report-loading">Loading report…</div>;
  }
  if (error || !analysis) {
    return <div className="geo-report-loading">Report unavailable: {error || "not found"}</div>;
  }

  const businessName = analysis.business_name || "Your Business";
  const prospectDomain = (analysis.prospect_url || "")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
  // Headline metric is Modern Site Infrastructure (the score MyAgent reliably
  // wins). Fall back to score_overall for legacy analyses predating the
  // score_infrastructure column.
  const scoreOverall =
    analysis.score_infrastructure != null
      ? Math.round(Number(analysis.score_infrastructure))
      : Math.round(Number(analysis.score_overall || 0));
  const projOverall =
    analysis.projected_infrastructure != null
      ? Math.round(Number(analysis.projected_infrastructure))
      : (analysis.projected_overall != null
         ? Math.round(Number(analysis.projected_overall))
         : null);
  const geoScore = Math.round(Number(analysis.geo_score || 0));
  const seoScore = Math.round(Number(analysis.seo_score || 0));
  const date = formatDate(analysis.updated_at || analysis.created_at);

  return (
    <div className="v9-report">
      <div className="v9-toolbar no-print">
        <button onClick={() => window.print()}>Save as PDF / Print</button>
      </div>

      <div className="v9-page">
        {/* HEADER — same pattern as v9 email */}
        <div className="v9-header">
          <div className="v9-logo">
            <div className="v9-logo-mark">
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%2224%2024%20152%20152%22%3E%3Cpath%20d%3D%22M100%2034%20Q108%2088%20166%20100%20Q108%20112%20100%20166%20Q92%20112%2034%20100%20Q92%2088%20100%2034Z%22%20fill%3D%22%23ffffff%22%2F%3E%3C%2Fsvg%3E"
                alt=""
                width={26}
                height={26}
              />
            </div>
            <span className="v9-logo-text">
              <span style={{ color: COLOR_BRAND }}>My</span>
              <span style={{ color: COLOR_TEXT_PRIMARY }}>Agent</span>
            </span>
          </div>
          <div className="v9-date">{date}</div>
        </div>

        {/* TITLE + SUBTITLE */}
        <h1 className="v9-title">Website Intelligence Report</h1>
        <div className="v9-subtitle">Prepared for {businessName} · {prospectDomain}</div>

        {/* SCORE COMPARISON — v9 email idiom: red label / green label, no boxes, no letters, no /100 */}
        <div className="v9-score-row">
          <div className="v9-score-side v9-score-current">Your Site: {scoreOverall}%</div>
          <div className="v9-score-sep">·</div>
          <div className="v9-score-side v9-score-myagent">
            <span style={{ color: COLOR_BRAND }}>My</span>
            <span style={{ color: COLOR_TEXT_PRIMARY }}>Agent</span>
            <span style={{ color: COLOR_GREEN }}> {projOverall != null ? projOverall : "—"}%</span>
          </div>
        </div>

        {/* ANALYSIS NARRATIVE */}
        <p className="v9-body">
          We analyzed <strong>{prospectDomain}</strong> across 8 dimensions covering
          traditional SEO fundamentals, AI platform readiness, and conversion
          optimization. Your current site scores <strong>{scoreOverall}%</strong>.
          {projOverall != null && (
            <> The optimized MyAgent version we built for you scores <strong>{projOverall}%</strong>.</>
          )}
        </p>

        {/* 8-DIMENSION SCORING — clean table, just percentages */}
        <h2 className="v9-h2">8-Dimension Scoring</h2>
        <table className="v9-dim-table">
          <tbody>
            <DimensionRow label="Modern Site Infrastructure" score={analysis.score_infrastructure} />
            <DimensionRow label="SEO Fundamentals" score={analysis.score_seo} />
            <DimensionRow label="Content Depth & E-E-A-T" score={analysis.score_content} />
            <DimensionRow label="GEO Readiness (AI Platforms)" score={analysis.score_geo_readiness} />
            <DimensionRow label="Performance" score={analysis.score_performance} />
            <DimensionRow label="Mobile" score={analysis.score_mobile} />
            <DimensionRow label="Design" score={analysis.score_design} />
            <DimensionRow label="Conversion" score={analysis.score_conversion} />
            <DimensionRow label="Security" score={analysis.score_security} />
          </tbody>
        </table>

        {/* AI PLATFORM READINESS */}
        <h2 className="v9-h2">AI Platform Readiness</h2>
        <p className="v9-body">
          <strong>GEO Score: {geoScore}%</strong> — measures whether AI search engines
          (ChatGPT, Perplexity, Google AI Overviews, Gemini) can find, cite, and
          accurately describe your business.
        </p>
        <p className="v9-body">
          <strong>SEO Score: {seoScore}%</strong> — measures traditional Google ranking
          signals.
        </p>

        {/* DETAILED FINDINGS — v9 card style */}
        <h2 className="v9-h2">Detailed Findings</h2>
        <p className="v9-body">
          {analysis.findings.length} issues identified across your site.
        </p>
        {analysis.findings.length === 0 ? (
          <p className="v9-body v9-muted"><em>No findings surfaced.</em></p>
        ) : (
          analysis.findings.map((f, i) => (
            <FindingCard
              key={i}
              icon={FINDING_ICON_CYCLE[i % FINDING_ICON_CYCLE.length]}
              title={f.title || ""}
              description={f.description || ""}
            />
          ))
        )}

        {/* QUICK WINS — v9 card style */}
        <h2 className="v9-h2">Quick Wins — Already Live on Your New Site</h2>
        <p className="v9-body">
          {analysis.quick_wins.length} actionable recommendations — all already built into
          the MyAgent version of your site.
        </p>
        {analysis.quick_wins.length === 0 ? (
          <p className="v9-body v9-muted"><em>No quick wins surfaced.</em></p>
        ) : (
          analysis.quick_wins.map((q, i) => (
            <FindingCard
              key={i}
              icon={FINDING_ICON_CYCLE[i % FINDING_ICON_CYCLE.length]}
              title={q.title || ""}
              description={q.description || ""}
            />
          ))
        )}

        {/* TRUST BADGES — v9 email idiom */}
        <div className="v9-trust">
          <span>✓ No Setup Fees</span>
          <span>✓ 14-Day Free Trial</span>
          <span>✓ No Credit Card</span>
          <span>✓ Cancel Anytime</span>
        </div>

        {/* FOOTER — v9 */}
        <div className="v9-footer">
          <div className="v9-footer-logo">
            <div className="v9-logo-mark v9-logo-mark-sm">
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%2224%2024%20152%20152%22%3E%3Cpath%20d%3D%22M100%2034%20Q108%2088%20166%20100%20Q108%20112%20100%20166%20Q92%20112%2034%20100%20Q92%2088%20100%2034Z%22%20fill%3D%22%23ffffff%22%2F%3E%3C%2Fsvg%3E"
                alt=""
                width={14}
                height={14}
              />
            </div>
            <span>
              <span style={{ color: COLOR_BRAND }}>My</span>
              <span style={{ color: COLOR_TEXT_PRIMARY }}>Agent</span>
            </span>
          </div>
          <div className="v9-footer-tagline">
            24/7 AI Voice Agents for Your Business · <a href="https://get-myagent.com">get-myagent.com</a>
          </div>
          <div className="v9-footer-meta">
            Prepared for {businessName} · {date} · © 2026 MyAgent
          </div>
        </div>
      </div>
    </div>
  );
}
