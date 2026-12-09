
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import Features from "@/components/landing/Features";
import Comparison from "@/components/landing/Comparison";
import FAQ from "@/components/landing/FAQ";
import CTA from "@/components/landing/CTA";
import Footer from "@/components/landing/Footer";
import CompaniesShowcase from "@/components/landing/CompaniesShowcase";

const Home = () => {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#0b0b0c]">
      <Navbar />
      <Hero />
      <HowItWorks />
      <Features />
      <CompaniesShowcase />
      <Comparison />
      <FAQ />
      {/* <CTA /> */}
      <Footer />
    </main>
  );
};

export default Home;
