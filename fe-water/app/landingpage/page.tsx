import NavBar from "@/components/landing/NavBar";
import Hero from "@/components/landing/Hero";
import Solution from "@/components/landing/Solution";
import Footer from "@/components/landing/Footer";

export const metadata = {
  title: "ThermaTrace — Thermal Water Intelligence",
  description:
    "Real-time satellite and sensor-based thermal pollution monitoring for water bodies near industrial facilities. Seed-stage climate-tech.",
};

export default function LandingPage() {
  return (
    <>
      <NavBar />
      <main>
        <Hero />
        <Solution />
      </main>
      <Footer />
    </>
  );
}
