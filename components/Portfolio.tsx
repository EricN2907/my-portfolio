import ContentProvider from "./ContentProvider";
import type { PortfolioContent } from "@/lib/models";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Services from "@/components/Services";
import TechStack from "@/components/TechStack";
import Experience from "@/components/Experience";
import Projects from "@/components/Projects";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import ScrollProgress from "@/components/ScrollProgress";
import ScrollReveal from "@/components/ScrollReveal";
import MusicPlayer from "@/components/MusicPlayer";

export default function Portfolio({ content, preview = false }: { content: PortfolioContent; preview?: boolean }) {
  return (
    <ContentProvider content={content}>
      <main className="main-wrapper">
        <ScrollProgress />
        <ScrollReveal />

        <Navbar />
        <Hero />
        <About />
        <Services />
        <TechStack />
        <Experience />
        <Projects />
        <Contact />
        <Footer />
      </main>
      <MusicPlayer preview={preview || process.env.NODE_ENV === "development"} />
    </ContentProvider>
  );
}
