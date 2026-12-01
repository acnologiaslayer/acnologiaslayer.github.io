import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSeo } from "../useSeo";
import { homeSeo } from "../seo";
import { scrollToId } from "../scrollTo";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Work from "../components/Work";
import Services from "../components/Services";
import About from "../components/About";
import Experience from "../components/Experience";
import LatestWriting from "../components/LatestWriting";
import Contact from "../components/Contact";

export default function Home() {
  const location = useLocation();
  useSeo(homeSeo());

  // Arriving with a hash (e.g. /#work from a case study): scroll to it.
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace(/^#/, "");
      requestAnimationFrame(() => scrollToId(id));
    }
  }, [location.hash]);

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Work />
        <Services />
        <About />
        <Experience />
        <LatestWriting />
        <Contact />
      </main>
    </>
  );
}
