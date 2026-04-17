import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import damianProfile from "@/assets/damian-profile.jpg";

const About = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-primary/5 flex flex-col">
      <Header />
      
      {/* About Founder Section */}
      <section className="px-4 py-16 md:py-24 flex-1">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold gradient-text leading-relaxed mb-12">
              About the Founder
            </h1>
          </motion.div>

          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
            whileHover={{ y: -4 }}
          >
            <div className="bg-card border border-border rounded-xl shadow-md p-8 md:p-12 relative overflow-hidden hover:shadow-xl transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5" />
              <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary via-secondary to-accent animate-pulse blur-xl opacity-30" />
                  <Avatar className="relative h-40 w-40 border-4 border-primary/30">
                    <AvatarImage src={damianProfile} alt="Damian Schaeffer" />
                    <AvatarFallback className="text-4xl bg-gradient-to-br from-primary to-secondary text-primary-foreground">DS</AvatarFallback>
                  </Avatar>
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-2xl font-bold text-foreground mb-1">Damian Schaeffer</h2>
                  <p className="text-sm font-medium text-muted-foreground mb-4">Founder & CEO</p>
                  <p className="text-foreground/80 leading-relaxed">
                    Damian started this company because he saw too many small business owners stressed about missing calls, 
                    losing leads, and working around the clock. He believes every business deserves the same 24/7 support 
                    that big companies have—without the complexity or the price tag. His goal is simple: help you sleep 
                    better knowing your customers are always taken care of.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default About;
