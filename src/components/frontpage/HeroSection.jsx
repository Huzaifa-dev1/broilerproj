import HeroContent from "./HeroContent";
import BackVideo from "./BackVideo";
import Footer from "./Footer";
import Navbar from "./Navbar";

export default function HeroSection() {
  return (
    <section className="relative min-h-screen w-full overflow-hidden">
      <Navbar />
      <BackVideo />
      <HeroContent />
      <Footer />

    </section>
  );
}
