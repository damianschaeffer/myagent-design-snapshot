import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import BusinessPageNav from "@/components/business-page/BusinessPageNav";
import BusinessPageHero from "@/components/business-page/BusinessPageHero";
import BusinessPageAbout from "@/components/business-page/BusinessPageAbout";
import BusinessPageServices from "@/components/business-page/BusinessPageServices";
import BusinessPageContact from "@/components/business-page/BusinessPageContact";
import BusinessPageFooter from "@/components/business-page/BusinessPageFooter";
import BusinessPageChatWidget from "@/components/business-page/BusinessPageChatWidget";
import "@/styles/business-page.css";

interface BusinessPageData {
  id: string;
  slug: string;
  agent_id: string | null;
  space_id: string;
  is_published: boolean;
  theme_mode: string;
  business_name: string;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  font_family: string;
  hero_image_url: string | null;
  hero_headline: string | null;
  hero_subheadline: string | null;
  hero_cta_text: string | null;
  hero_cta_url: string | null;
  about_headline: string | null;
  about_content: string | null;
  team_members: Array<{ name: string; role: string; photo_url?: string; bio?: string }>;
  services: Array<{ name: string; description: string; icon?: string }>;
  contact_email: string | null;
  contact_phone: string | null;
  contact_address: string | null;
  contact_form_enabled: boolean;
  social_links: Record<string, string>;
  footer_text: string | null;
  meta_title: string | null;
  meta_description: string | null;
  // Prospect-engine demo HTML (Firecrawl-scraped + enhanced + widget-injected).
  // When set, we render via iframe srcDoc; otherwise we render structured
  // components from the rest of the fields (user-owned pages).
  custom_html?: string | null;
  // v2 static-HTML rendering — when site_version === "v2", this page becomes
  // an iframe host pointing at serve-prospect-site (5-page static site in
  // Supabase Storage). See docs/design-md/ARCHITECTURE.md §3.
  site_version?: string;
  pages_generated?: number;
  image_sources?: unknown[];
}

export default function BusinessPage() {
  const { slug, page } = useParams<{ slug: string; page?: string }>();
  const currentPage = page || "home";
  const [data, setData] = useState<BusinessPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;

    const fetchPage = async () => {
      setLoading(true);
      // Use .select() on business_pages — anon key can read published pages via RLS
      const { data: pageData, error } = await supabase
        .from("business_pages" as any)
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .single();

      if (error || !pageData) {
        setNotFound(true);
      } else {
        setData(pageData as unknown as BusinessPageData);
        // Set document title
        document.title = (pageData as any).meta_title || (pageData as any).business_name || "Business Page";
        // Set meta description
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && (pageData as any).meta_description) {
          metaDesc.setAttribute("content", (pageData as any).meta_description);
        }
      }
      setLoading(false);
    };

    fetchPage();
  }, [slug]);

  // Modern Site Infrastructure injection — Schema.org JSON-LD + Open Graph
  // meta + canonical + favicon. MyAgent sites reliably score 90+ on the
  // `score_infrastructure` metric because this effect writes all 9 checks
  // into the head on every /site/{slug} render. Firecrawl (the analyzer's
  // scraper) executes JS and reads the post-render DOM, so these tags are
  // visible to `prospect-analyzer`. Cleanup on unmount removes our tags
  // so other routes aren't polluted.
  useEffect(() => {
    if (!data) return;
    const slugForUrl = data.slug;
    const canonicalUrl = `https://get-myagent.com/site/${slugForUrl}`;
    const logoOrHero = (data as any).logo_url || (data as any).hero_image_url || "";
    const description =
      (data as any).meta_description ||
      (data as any).about_content?.slice(0, 160) ||
      `${data.business_name} — Professional Services`;
    const social = (data as any).social_links as Record<string, string> | undefined;
    const sameAs = social
      ? Object.values(social).filter((v) => typeof v === "string" && v.startsWith("http"))
      : [];

    // Build Schema.org Organization JSON-LD — reliably recognized by
    // Google, ChatGPT, Perplexity, Gemini for entity resolution.
    const jsonLd: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: data.business_name,
      url: canonicalUrl,
      description,
      ...(logoOrHero ? { image: logoOrHero, logo: logoOrHero } : {}),
      ...((data as any).contact_phone ? { telephone: (data as any).contact_phone } : {}),
      ...((data as any).contact_email ? { email: (data as any).contact_email } : {}),
      ...((data as any).contact_address
        ? { address: { "@type": "PostalAddress", streetAddress: (data as any).contact_address } }
        : {}),
      ...(sameAs.length > 0 ? { sameAs } : {}),
    };

    // Upsert helper — reuses an element by selector or creates it. All
    // injected elements carry data-bp="1" so we can sweep them on unmount.
    const upsertLink = (rel: string, href: string, extraAttr?: [string, string]) => {
      let el = document.head.querySelector(
        `link[rel="${rel}"][data-bp="1"]`,
      ) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement("link");
        el.setAttribute("rel", rel);
        el.setAttribute("data-bp", "1");
        document.head.appendChild(el);
      }
      el.setAttribute("href", href);
      if (extraAttr) el.setAttribute(extraAttr[0], extraAttr[1]);
    };
    const upsertMeta = (propOrName: string, value: string, kind: "name" | "property" = "property") => {
      if (!value) return;
      let el = document.head.querySelector(
        `meta[${kind}="${propOrName}"][data-bp="1"]`,
      ) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(kind, propOrName);
        el.setAttribute("data-bp", "1");
        document.head.appendChild(el);
      }
      el.setAttribute("content", value);
    };

    // canonical
    upsertLink("canonical", canonicalUrl);
    // favicon — fall back to the MyAgent mark if the prospect had none
    upsertLink(
      "icon",
      logoOrHero || "https://get-myagent.com/favicon.ico",
      ["type", "image/png"],
    );

    // viewport (usually set in index.html; reassert so the analyzer
    // reliably sees it regardless of render timing)
    upsertMeta("viewport", "width=device-width, initial-scale=1", "name");
    upsertMeta("description", description, "name");

    // Open Graph
    upsertMeta("og:type", "website");
    upsertMeta("og:site_name", "MyAgent");
    upsertMeta("og:title", (data as any).meta_title || data.business_name);
    upsertMeta("og:description", description);
    upsertMeta("og:url", canonicalUrl);
    if (logoOrHero) upsertMeta("og:image", logoOrHero);

    // Twitter card
    upsertMeta("twitter:card", "summary_large_image", "name");
    upsertMeta("twitter:title", (data as any).meta_title || data.business_name, "name");
    upsertMeta("twitter:description", description, "name");
    if (logoOrHero) upsertMeta("twitter:image", logoOrHero, "name");

    // Schema.org JSON-LD
    let jsonLdEl = document.head.querySelector(
      'script[type="application/ld+json"][data-bp="1"]',
    ) as HTMLScriptElement | null;
    if (!jsonLdEl) {
      jsonLdEl = document.createElement("script");
      jsonLdEl.setAttribute("type", "application/ld+json");
      jsonLdEl.setAttribute("data-bp", "1");
      document.head.appendChild(jsonLdEl);
    }
    jsonLdEl.textContent = JSON.stringify(jsonLd);

    return () => {
      document.head.querySelectorAll('[data-bp="1"]').forEach((el) => el.remove());
    };
  }, [data]);

  // Visitor theme toggle — must be before early returns (React hooks rule)
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Sync theme when data loads
  useEffect(() => {
    if (!data) return;
    const stored = sessionStorage.getItem(`bp-theme-${data.slug}`);
    if (stored === "light" || stored === "dark") {
      setTheme(stored);
    } else {
      setTheme(data.theme_mode === "dark" ? "dark" : "light");
    }
  }, [data]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (data) sessionStorage.setItem(`bp-theme-${data.slug}`, next);
  };

  if (loading) {
    return (
      <div className="bp-loading">
        <div className="bp-spinner" />
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="bp-not-found">
        <h1>404</h1>
        <p>This page doesn't exist or hasn't been published yet.</p>
      </div>
    );
  }

  // v2 branch: render the static HTML site inside a full-viewport iframe.
  // The iframe src uses a Cloudflare Pages Function at /api/prospect-site/
  // because Supabase's edge-runtime + storage force Content-Type: text/plain
  // on HTML responses, which makes browsers render raw HTML as text. The
  // Pages Function proxies the HTML from Supabase storage with the correct
  // Content-Type: text/html; charset=utf-8.
  //
  // The outer shell still carries the Schema.org / OG / canonical tags from
  // the head-effect above, so crawlers see entity data even though body
  // content lives in the iframe. The static HTML includes its own
  // nav/footer/Sophia widget — no BusinessPageNav/Footer/ChatWidget needed.
  if (data.site_version === "v2") {
    const iframePage = currentPage === "home" ? "" : `/${encodeURIComponent(currentPage)}`;
    const iframeSrc = `/api/prospect-site/${encodeURIComponent(data.slug)}${iframePage}`;
    const iframeTitle = `${data.business_name} — ${currentPage}`;
    return (
      <div style={{ margin: 0, padding: 0, width: "100vw", height: "100vh" }}>
        <iframe
          src={iframeSrc}
          title={iframeTitle}
          loading="eager"
          style={{
            width: "100vw",
            height: "100vh",
            border: 0,
            display: "block",
          }}
        />
      </div>
    );
  }

  const themeClass = theme === "dark" ? "bp-dark" : "bp-light";

  return (
    <div
      className={`bp-root ${themeClass} bp-cta-${data.cta_button_style || 'solid'}`}
      style={{
        "--bp-primary": data.primary_color,
        "--bp-secondary": data.secondary_color,
        "--bp-font": `'${data.font_family}', system-ui, -apple-system, sans-serif`,
        "--bp-cta-color": data.cta_button_color || data.primary_color,
        "--bp-cta-radius": data.cta_button_radius === 'square' ? '4px' : data.cta_button_radius === 'pill' ? '999px' : '8px',
        "--bp-cta-style": data.cta_button_style || 'solid',
      } as React.CSSProperties}
    >
      <BusinessPageNav
        businessName={data.business_name}
        logoUrl={data.logo_url}
        logoHeight={data.logo_height ?? 38}
        showNameInHeader={data.show_name_in_header ?? !data.logo_url}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Render page section based on URL */}
      {currentPage === "home" && (
        <>
          <BusinessPageHero
            imageUrl={data.hero_image_url}
            imageOpacity={data.hero_image_opacity ?? 0.3}
            imageSize={data.hero_image_size ?? 100}
            showPoweredBadge={data.show_powered_badge ?? true}
            headline={data.hero_headline}
            subheadline={data.hero_subheadline}
            ctaText={data.hero_cta_text}
            ctaUrl={data.hero_cta_url}
            businessName={data.business_name}
          />
          {/* Home shows a preview of services */}
          <BusinessPageServices services={(data.services || []).slice(0, 3)} />
        </>
      )}

      {currentPage === "about" && (
        <BusinessPageAbout
          headline={data.about_headline}
          content={data.about_content}
          teamMembers={data.team_members}
          showTeamPhotos={data.show_team_photos ?? true}
        />
      )}

      {currentPage === "services" && (
        <BusinessPageServices services={data.services || []} />
      )}

      {currentPage === "contact" && (
        <BusinessPageContact
          slug={data.slug}
          email={data.contact_email}
          phone={data.contact_phone}
          address={data.contact_address}
          formEnabled={data.contact_form_enabled}
        />
      )}

      <BusinessPageFooter
        businessName={data.business_name}
        footerText={data.footer_text}
        socialLinks={data.social_links}
      />

      {data.agent_id && (
        <BusinessPageChatWidget
          agentId={data.agent_id}
          businessName={data.business_name}
          brandColor={data.primary_color}
          brandSecondary={data.secondary_color}
        />
      )}
    </div>
  );
}
