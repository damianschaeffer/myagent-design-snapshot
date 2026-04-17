import React from "react";
import { motion } from "framer-motion";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FileText, MessageSquare, Phone, Shield, AlertTriangle, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const sectionVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 },
};

const Terms = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="px-4 py-16 md:py-24 text-center">
          <div className="max-w-3xl mx-auto">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mb-6 shadow-lg">
                <FileText className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold gradient-text leading-relaxed mb-4">
                Terms & Conditions
              </h1>
              <p className="text-xl text-muted-foreground">
                Clear, honest terms for a clear, honest service.
              </p>
            </motion.div>
          </div>
        </section>

        <div className="container mx-auto max-w-4xl px-4 pb-16 space-y-12">
          {/* SMS Messaging Terms */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">SMS Messaging Terms</h2>
            </div>
            <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-md space-y-4" style={{ borderTopWidth: '4px', borderTopColor: 'hsl(var(--primary))' }}>
              <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                <p>
                  <strong className="text-foreground">Program Name:</strong> MyAgent AI Setup Alerts
                </p>
                <p>
                  <strong className="text-foreground">Program Description:</strong> When you create a MyAgent AI account, 
                  you may receive transactional SMS messages related to your account setup, including call forwarding 
                  dial codes, agent configuration links, and service notifications from MyAgent AI (Natyv Ventures LLC).
                </p>
                <p>
                  <strong className="text-foreground">Message Frequency:</strong> Message frequency varies. Typically 
                  1–5 messages are sent during initial account setup. No recurring marketing messages will be sent.
                </p>
                <p>
                  <strong className="text-foreground">Message & Data Rates:</strong> Message and data rates may apply 
                  depending on your wireless carrier and plan. Contact your carrier for details.
                </p>
                <div className="bg-muted/50 border border-border rounded-lg p-4 my-4">
                  <p className="font-semibold text-foreground mb-2">Opt-Out & Help Instructions</p>
                  <ul className="space-y-1.5">
                    <li>
                      Reply <strong className="text-foreground">STOP</strong> to any message to opt out and stop receiving messages.
                    </li>
                    <li>
                      Reply <strong className="text-foreground">HELP</strong> for assistance, or contact us at{' '}
                      <a href="mailto:hello@get-myagent.com" className="text-primary hover:underline">hello@get-myagent.com</a>.
                    </li>
                  </ul>
                </div>
                <p>
                  <strong className="text-foreground">Carrier Liability:</strong> Carriers are not liable for any 
                  delayed or undelivered messages.
                </p>
                <p>
                  <strong className="text-foreground">Privacy:</strong> Your SMS opt-in data and consent will not be 
                  shared with any third parties for marketing or promotional purposes. See our{' '}
                  <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link> for full details 
                  on how we handle your data.
                </p>
              </div>
            </div>
          </motion.section>

          {/* Service Terms */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#9333EA] flex items-center justify-center">
                <Phone className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Service Terms</h2>
            </div>
            <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-md space-y-4" style={{ borderTopWidth: '4px', borderTopColor: '#9333EA' }}>
              <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                <p>
                  MyAgent AI provides AI-powered voice agent services for businesses. By creating an account, 
                  you agree to the following:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>You are authorized to manage the phone number(s) you register with our service.</li>
                  <li>You will not use MyAgent AI for any illegal, deceptive, or prohibited messaging purposes.</li>
                  <li>You acknowledge that call forwarding setup requires carrier-level activation on your phone line.</li>
                  <li>You are responsible for maintaining the accuracy of your account information.</li>
                  <li>Trial accounts include a 14-day evaluation period with full feature access.</li>
                </ul>
              </div>
            </div>
          </motion.section>

          {/* Data & Privacy */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#16A34A] flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Data & Privacy</h2>
            </div>
            <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-md space-y-4" style={{ borderTopWidth: '4px', borderTopColor: '#16A34A' }}>
              <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                <p>
                  Your data is protected by enterprise-grade encryption and row-level security. For full details, 
                  see our <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>All data is encrypted at rest with AES-256.</li>
                  <li>Your account data is fully isolated from other users.</li>
                  <li>You may export or delete all your data at any time.</li>
                  <li>We do not sell, rent, or share your personal information for marketing purposes.</li>
                  <li>All the above categories exclude text messaging originator opt-in data and consent; this information will not be shared with any third parties.</li>
                </ul>
              </div>
            </div>
          </motion.section>

          {/* AI Agent Actions & Third-Party Account Access */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">AI Agent Actions & Connected Accounts</h2>
            </div>
            <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-md space-y-4" style={{ borderTopWidth: '4px', borderTopColor: '#2563EB' }}>
              <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                <p>
                  Your MyAgent AI agent can take actions on your behalf within the LifeOS platform and
                  connected third-party accounts (such as Google Calendar, Google Contacts, and Google Drive).
                  By connecting your accounts and configuring your agent, you agree to the following:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-foreground">Agent acts on your behalf:</strong> When you connect a third-party account
                    (e.g., Google), your agent may read, create, and modify data within the permissions you granted.
                    For example, your agent may create calendar events, look up contacts, or read files you selected.
                  </li>
                  <li>
                    <strong className="text-foreground">Permission levels you control:</strong> You can set each action to
                    "Auto" (agent acts immediately), "Confirm" (agent asks you first via message), or "Off" (agent never
                    performs this action). Default settings favor confirmation for write operations.
                  </li>
                  <li>
                    <strong className="text-foreground">Audit trail:</strong> All actions your agent takes are logged in your
                    LifeOS Activity feed. You can review what your agent did at any time.
                  </li>
                  <li>
                    <strong className="text-foreground">Revocation:</strong> You can disconnect any third-party account at any
                    time from your Settings page, which immediately revokes your agent's access to that service.
                  </li>
                  <li>
                    <strong className="text-foreground">Image and media processing:</strong> When you send photos or documents
                    to your agent (e.g., receipts, business cards, handwritten notes), the agent may use AI vision
                    capabilities to extract information and take actions such as creating contacts, logging expenses,
                    or saving notes. The original media is stored securely in your LifeOS Files.
                  </li>
                  <li>
                    <strong className="text-foreground">Proactive actions:</strong> With your permission, your agent may
                    proactively send you briefings, meeting prep, and reminders via iMessage or SMS. You control
                    the timing, content, and frequency of these messages through your agent preferences.
                  </li>
                </ul>
                <div className="bg-muted/50 border border-border rounded-lg p-4 mt-4">
                  <p className="font-semibold text-foreground mb-2">Accuracy Disclaimer</p>
                  <p>
                    While your AI agent strives to be accurate, it may occasionally misinterpret requests
                    or extract incorrect information from images or documents. You are responsible for reviewing
                    agent actions, particularly those involving third-party account modifications (e.g., calendar
                    events, contact updates). MyAgent AI is not liable for actions taken by your agent based on
                    misinterpreted instructions or inaccurate data extraction.
                  </p>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Limitation of Liability */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#EA580C] flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Limitation of Liability</h2>
            </div>
            <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-md" style={{ borderTopWidth: '4px', borderTopColor: '#EA580C' }}>
              <p className="text-sm text-muted-foreground leading-relaxed">
                MyAgent AI (Natyv Ventures LLC) provides this service "as is" without warranties of any kind. 
                We are not liable for any missed calls, delayed messages, or service interruptions. 
                Wireless carriers are not liable for delayed or undelivered messages. Our total liability 
                shall not exceed the amount paid by you for the service in the preceding 12 months.
              </p>
            </div>
          </motion.section>

          {/* Contact */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-center"
          >
            <div className="p-8 md:p-10 bg-card border border-border rounded-xl">
              <h3 className="text-xl font-bold text-foreground mb-2">Questions About Our Terms?</h3>
              <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
                We're happy to clarify anything. Reach out anytime.
              </p>
              <Link to="/contact">
                <Button className="btn-gradient gap-2">
                  <Mail className="w-4 h-4" />
                  Contact Us
                </Button>
              </Link>
            </div>
          </motion.section>

          <p className="text-center text-xs text-muted-foreground">
            MyAgent AI (Natyv Ventures LLC) · Last updated: April 8, 2026 · <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Terms;
