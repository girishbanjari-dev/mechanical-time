import { Film } from "@/components/Film";
import { Assembly } from "@/components/sections/Assembly";
import { Footer } from "@/components/sections/Footer";
import { Heartbeat } from "@/components/sections/Heartbeat";
import { Hero } from "@/components/sections/Hero";
import { Movement } from "@/components/sections/Movement";
import { Reveal } from "@/components/sections/Reveal";
import { Winding } from "@/components/sections/Winding";

export default function Page() {
  return (
    <>
      <Film>
        <Hero />
        <Assembly />
        <Movement />
        <Heartbeat />
        <Winding />
        <Reveal />
      </Film>
      <Footer />
    </>
  );
}
