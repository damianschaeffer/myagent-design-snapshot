import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OurPromiseSection } from "@/components/OurPromiseSection";

const OurPromise = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <OurPromiseSection />
      <Footer />
    </div>
  );
};

export default OurPromise;
