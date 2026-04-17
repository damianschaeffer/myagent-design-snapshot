import { useState, FormEvent } from "react";
import { motion } from "framer-motion";

interface BusinessPageContactProps {
  slug: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  formEnabled?: boolean;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export default function BusinessPageContact({
  slug,
  email,
  phone,
  address,
  formEnabled = true,
}: BusinessPageContactProps) {
  const [formState, setFormState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [formData, setFormData] = useState({
    name: "", email: "", phone: "", message: "", _hp: "",
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData._hp) return;
    setFormState("sending");
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/submit-contact-form`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug, name: formData.name, email: formData.email,
          phone: formData.phone, message: formData.message,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setFormState("sent");
    } catch {
      setFormState("error");
    }
  };

  const hasContactInfo = email || phone || address;

  return (
    <section className="bp-section bp-section-alt" id="contact">
      <div className="bp-container">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
        >
          <div className="bp-section-label">Reach Out</div>
          <h2 className="bp-section-title">Get In Touch</h2>
          <p className="bp-section-subtitle">
            Send us a message and we'll respond as soon as possible.
          </p>
        </motion.div>

        <div className="bp-contact-layout">
          {formEnabled && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              {formState === "sent" ? (
                <motion.div
                  className="bp-form-success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="bp-form-success-icon">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h3>Message Sent!</h3>
                  <p>Thank you for reaching out. We'll get back to you shortly.</p>
                </motion.div>
              ) : (
                <form className="bp-contact-form" onSubmit={handleSubmit}>
                  <div className="bp-input-group">
                    <label htmlFor="bp-name">Name</label>
                    <input id="bp-name" type="text" required value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Your name" />
                  </div>
                  <div className="bp-input-group">
                    <label htmlFor="bp-email">Email</label>
                    <input id="bp-email" type="email" required value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="you@company.com" />
                  </div>
                  <div className="bp-input-group">
                    <label htmlFor="bp-phone">Phone (optional)</label>
                    <input id="bp-phone" type="tel" value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="(555) 123-4567" />
                  </div>
                  <div className="bp-input-group">
                    <label htmlFor="bp-message">Message</label>
                    <textarea id="bp-message" required value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Tell us how we can help..." />
                  </div>
                  <div className="bp-hp">
                    <input type="text" tabIndex={-1} autoComplete="off" value={formData._hp}
                      onChange={(e) => setFormData({ ...formData, _hp: e.target.value })} />
                  </div>
                  <button type="submit" className="bp-submit-btn" disabled={formState === "sending"}>
                    {formState === "sending" ? "Sending..." : "Send Message"}
                  </button>
                  {formState === "error" && (
                    <p style={{ color: "#ef4444", fontSize: "0.9rem", margin: 0 }}>
                      Something went wrong. Please try again.
                    </p>
                  )}
                </form>
              )}
            </motion.div>
          )}

          {hasContactInfo && (
            <motion.div
              className="bp-contact-info"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: 0.25 }}
            >
              {email && (
                <div className="bp-contact-info-item">
                  <div className="bp-contact-info-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                      <polyline points="22,6 12,13 2,6"/>
                    </svg>
                  </div>
                  <div><h4>Email</h4><p>{email}</p></div>
                </div>
              )}
              {phone && (
                <div className="bp-contact-info-item">
                  <div className="bp-contact-info-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                  </div>
                  <div><h4>Phone</h4><p>{phone}</p></div>
                </div>
              )}
              {address && (
                <div className="bp-contact-info-item">
                  <div className="bp-contact-info-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                    </svg>
                  </div>
                  <div><h4>Location</h4><p>{address}</p></div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
