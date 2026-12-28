import { Chapter } from "./Chapter";

export function Hero() {
  return (
    <Chapter id="hero" label="Introduction">
      <div className="hero-copy sticky top-0 flex h-[100svh] flex-col justify-end px-6 pb-[9svh] md:px-[7vw]">
        <h1 className="font-display text-[clamp(2.5rem,7.4vw,7.6rem)] leading-[0.98] text-silver">TIME IS ENGINEERED.</h1>
        <p className="mt-5 max-w-md text-lg text-haze md:text-xl">Discover the art of mechanical precision.</p>
      </div>
    </Chapter>
  );
}
