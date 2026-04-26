import NavBar from "@/components/NavBar";
import Hero from "@/components/Hero";
import Solution from "@/components/Solution";
import Footer from "@/components/Footer";

export default function Page() {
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
