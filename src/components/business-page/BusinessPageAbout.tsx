import { motion } from "framer-motion";

interface TeamMember {
  name: string;
  role: string;
  photo_url?: string;
  bio?: string;
}

interface BusinessPageAboutProps {
  headline?: string | null;
  content?: string | null;
  teamMembers?: TeamMember[];
  showTeamPhotos?: boolean;
}

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] } },
};

export default function BusinessPageAbout({
  headline,
  content,
  teamMembers = [],
  showTeamPhotos = true,
}: BusinessPageAboutProps) {
  if (!content && teamMembers.length === 0) return null;

  return (
    <section className="bp-section" id="about">
      <div className="bp-container">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
        >
          <div className="bp-section-label">Our Story</div>
          <h2 className="bp-section-title">{headline || "About Us"}</h2>
        </motion.div>

        {content && (
          <motion.div
            className="bp-about-content"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: 0.15 }}
          >
            {content.split("\n\n").map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </motion.div>
        )}

        {teamMembers.length > 0 && (
          <motion.div
            className="bp-team-grid"
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-60px" }}
          >
            {teamMembers.map((member, i) => (
              <motion.div key={i} className="bp-team-card" variants={fadeUp}>
                {showTeamPhotos && member.photo_url ? (
                  <img
                    src={member.photo_url}
                    alt={member.name}
                    className="bp-team-avatar"
                    style={{ objectFit: "cover" }}
                  />
                ) : showTeamPhotos && !member.photo_url ? (
                  <div className="bp-team-avatar">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                ) : null}
                <h4>{member.name}</h4>
                <p className="role">{member.role}</p>
                {member.bio && <p className="bio">{member.bio}</p>}
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}
