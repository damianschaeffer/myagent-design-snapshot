import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export const WidgetConfiguratorPreview = () => {
  const [selectedColor, setSelectedColor] = useState("#8B5CF6");

  const colors = [
    "#ef4444", // red
    "#f97316", // orange
    "#eab308", // yellow
    "#22c55e", // green
    "#06b6d4", // cyan
    "#3b82f6", // blue
    "#8b5cf6", // purple
    "#ec4899", // pink
  ];

  return (
    <section className="px-4 py-16 md:py-24 bg-gradient-to-b from-primary/5 to-background">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold gradient-text mb-4">
            Make It Feel Like You
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Pick my colors. My agent should look like part of my business, not yours.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-12 items-center max-w-5xl mx-auto">
          {/* Widget Preview */}
          <motion.div
            initial={{ x: -50, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="relative"
          >
            <Card className="p-8 glass-card border-primary/20">
              <div className="space-y-4">
                <div className="flex items-center gap-3 mb-6">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: selectedColor }}
                  >
                    <MessageCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold">AI Assistant</h3>
                    <p className="text-sm text-muted-foreground">Online</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="bg-muted/50 rounded-lg p-3 max-w-[80%]">
                    <p className="text-sm">Hello! How can I help you today?</p>
                  </div>
                  <div
                    className="rounded-lg p-3 max-w-[80%] ml-auto text-white"
                    style={{ backgroundColor: selectedColor }}
                  >
                    <p className="text-sm">I'd like to learn more</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-4 border-t">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    className="flex-1 px-3 py-2 text-sm bg-muted/30 rounded-lg focus:outline-none focus:ring-2"
                    style={{ "--tw-ring-color": selectedColor } as any}
                  />
                  <button
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white"
                    style={{ backgroundColor: selectedColor }}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>

            {/* Floating Widget Button - CSS animation instead of Framer Motion infinite */}
            <div className="absolute -bottom-6 -right-6 animate-bounce-gentle">
              <button
                className="w-16 h-16 rounded-full shadow-2xl flex items-center justify-center text-white"
                style={{ backgroundColor: selectedColor }}
              >
                <MessageCircle className="w-8 h-8" />
              </button>
            </div>
          </motion.div>

          {/* Color Configurator */}
          <motion.div
            initial={{ x: 50, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="space-y-6"
          >
            <div>
              <h3 className="text-xl font-semibold mb-4">Pick a color that feels like you</h3>
              <div className="flex flex-wrap gap-3">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`w-12 h-12 rounded-full transition-all hover:scale-110 ${
                      selectedColor === color ? "ring-4 ring-offset-2 ring-offset-background" : ""
                    }`}
                    style={{ backgroundColor: color, borderColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="pt-6 border-t">
              <p className="text-muted-foreground mb-4">
                Want to give my agent a name, voice, and personality? I can do all that too.
              </p>
              <Button className="btn-gradient w-full hover:opacity-90 hover:shadow-lg transition-all" asChild>
                <Link to="/configurator">
                  Customize My Agent
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
