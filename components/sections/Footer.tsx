import { GitHubIcon } from "@/components/ui/GitHubIcon";
import { REPO_URL, WATCH_NAME } from "@/lib/brand";
import { POWER_RESERVE_HOURS } from "@/lib/mechanics/spring";

const SPECS = [
  ["Watch", WATCH_NAME],
  ["Movement", "Automatic, also wound by hand"],
  ["Beat", "21,600 an hour, or 3 Hz"],
  ["Power reserve", `${Math.round(POWER_RESERVE_HOURS)} hours`],
  ["Escapement", "Swiss lever, 15-tooth escape wheel"],
  ["Case", "40 mm, sapphire front and back"],
];

export function Footer() {
  return (
    <footer className="relative z-20 border-t border-bronze/40 bg-black px-6 py-16 md:px-[7vw] md:py-24">
      <div className="grid gap-12 md:grid-cols-[1fr_1.3fr]">
        <div className="max-w-sm">
          <p className="font-display text-2xl text-silver">The Art of Mechanical Time</p>
          <p className="mt-4 text-haze">
            {WATCH_NAME} is a concept watch. Its gears are real arithmetic: the tooth counts, ratios and beat on this page all work.
          </p>
          <a href="#hero" className="mt-6 inline-block text-champagne underline decoration-bronze underline-offset-4 hover:decoration-champagne">
            Take it apart again
          </a>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-6 flex w-fit items-center gap-3 text-silver transition-colors hover:text-champagne"
          >
            <GitHubIcon className="h-6 w-6 shrink-0" />
            <span>girishbanjari-dev/mechanical-time</span>
            <span className="sr-only">on GitHub, opens in a new tab</span>
          </a>
        </div>
        <dl className="divide-y divide-bronze/30 border-y border-bronze/30">
          {SPECS.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-4 py-3">
              <dt className="text-haze">{k}</dt>
              <dd className="text-silver">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </footer>
  );
}
