import { PowerReserve } from "@/components/ui/PowerReserve";
import { Beat } from "./Beat";
import { Chapter } from "./Chapter";

export function Winding() {
  return (
    <Chapter id="winding" label="Automatic versus manual winding">
      <Beat at={0.4}>
        <h2>Two ways to fill the spring</h2>
        <p>Manual and automatic watches keep time in exactly the same way. They differ only in what winds the mainspring.</p>
      </Beat>
      <Beat at={1.6}>
        <h2>Manual: you turn the crown</h2>
        <p>The crown turns the crown wheel, which turns the ratchet wheel, which tightens the spring. Eight turns here add about 21 hours.</p>
        <PowerReserve />
      </Beat>
      <Beat at={3.35} side="right">
        <h2>Automatic: you just wear it</h2>
        <p>A half-disc of gold swings whenever your wrist moves. Reversing gears make both directions count, and a long reduction turns easy swings into a strong, slow pull on the ratchet.</p>
        <PowerReserve />
      </Beat>
    </Chapter>
  );
}
