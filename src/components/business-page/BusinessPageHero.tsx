import { motion } from "framer-motion";

interface BusinessPageHeroProps {
  imageUrl?: string | null;
  imageOpacity?: number;
  imageSize?: number;
  headline?: string | null;
  subheadline?: string | null;
  ctaText?: string | null;
  ctaUrl?: string | null;
  businessName?: string;
  showPoweredBadge?: boolean;
}

export default function BusinessPageHero({
  imageUrl,
  imageOpacity = 0.3,
  imageSize = 100,
  headline,
  subheadline,
  ctaText,
  ctaUrl,
  businessName,
  showPoweredBadge = true,
}: BusinessPageHeroProps) {
  return (
    <section className="bp-hero">
      {imageUrl ? (
        <motion.div
          className="bp-hero-bg"
          style={{
            backgroundImage: `url(${imageUrl})`,
            opacity: imageOpacity,
            backgroundSize: imageSize <= 100 ? `${imageSize}%` : `${imageSize}%`,
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }}
          initial={{ scale: 1.15 }}
          animate={{ scale: 1.05 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
      ) : (
        <div className="bp-hero-gradient" />
      )}

      {/* Floating orbs */}
      <div className="bp-hero-orb bp-hero-orb-1" />
      <div className="bp-hero-orb bp-hero-orb-2" />

      <div className="bp-hero-content">
        {showPoweredBadge && (
          <motion.div
            className="bp-hero-badge"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <span className="bp-hero-badge-dot" />
            AI-Powered by MyAgent
          </motion.div>
        )}

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35 }}
        >
          {headline || businessName || "Welcome"}
        </motion.h1>

        {subheadline && (
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
          >
            {subheadline}
          </motion.p>
        )}

        {ctaText && (
          <motion.a
            href={ctaUrl || "#contact"}
            className="bp-hero-cta"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.65 }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
          >
            {ctaText}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </motion.a>
        )}
      </div>
    </section>
  );
}
