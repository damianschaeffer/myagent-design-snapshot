import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

interface BusinessPageNavProps {
  businessName: string;
  logoUrl?: string | null;
  logoHeight?: number;
  showNameInHeader?: boolean;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

const pages = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "services", label: "Services" },
  { id: "contact", label: "Contact" },
];

const SunIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
);

const MoonIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export default function BusinessPageNav({ businessName, logoUrl, logoHeight = 38, showNameInHeader = true, theme, onToggleTheme }: BusinessPageNavProps) {
  const { slug, page } = useParams();
  const currentPage = page || "home";
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <nav className={`bp-nav ${scrolled ? "scrolled" : ""}`}>
        <div className="bp-nav-inner">
          <Link to={`/site/${slug}`} className="bp-nav-logo">
            {logoUrl ? <img src={logoUrl} alt={businessName} style={{ height: `${logoHeight}px` }} /> : null}
            {showNameInHeader && <span>{businessName}</span>}
          </Link>

          <ul className="bp-nav-links">
            {pages.map((p) => (
              <li key={p.id}>
                <Link
                  to={p.id === "home" ? `/site/${slug}` : `/site/${slug}/${p.id}`}
                  className={currentPage === p.id ? "active" : ""}
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="bp-nav-actions">
            <button
              className="bp-theme-toggle"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>

            <a href="https://app.get-myagent.com" className="bp-nav-login bp-nav-login-desktop"
              target="_blank" rel="noopener noreferrer">
              Log In
            </a>
          </div>

          <button className="bp-hamburger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {menuOpen ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M3 12h18M3 6h18M3 18h18" />}
            </svg>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="bp-mobile-menu open"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {pages.map((p) => (
              <Link key={p.id}
                to={p.id === "home" ? `/site/${slug}` : `/site/${slug}/${p.id}`}
                onClick={() => setMenuOpen(false)}>
                {p.label}
              </Link>
            ))}
            <button className="bp-mobile-theme-toggle" onClick={onToggleTheme}>
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </button>
            <a href="https://app.get-myagent.com" target="_blank" rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}>
              Log In
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
