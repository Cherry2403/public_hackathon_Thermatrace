import NavBar from "@/components/NavBar";
import Hero from "@/components/Hero";
import Solution from "@/components/Solution";
import Tech from "@/components/Tech";
import BizModel from "@/components/BizModel";
import Team from "@/components/Team";
import Invest from "@/components/Invest";
import Footer from "@/components/Footer";

export default function Page() {
  return (
    <>
      <NavBar />
      <main>
        <Hero />
        <Solution />
        <BizModel />
        <Tech />
        <Team />
        <Invest />
      </main>
      <Footer />
    </>
  );
}
