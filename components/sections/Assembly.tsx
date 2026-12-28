import { Beat } from "./Beat";
import { Chapter } from "./Chapter";

export function Assembly() {
  return (
    <Chapter id="assembly" label="Exploded watch assembly">
      <Beat at={0.55}>
        <h2>It starts as a pile of parts</h2>
        <p>The case turns into place, then the main plate drops in. Every other part will be fixed to that plate.</p>
      </Beat>
      <Beat at={1.75}>
        <h2>The barrel goes in first</h2>
        <p>This flat drum holds the mainspring: a quarter of a metre of steel ribbon, about as thick as a hair, coiled around an arbor.</p>
      </Beat>
      <Beat at={2.95}>
        <h2>Then four wheels in a row</h2>
        <p>Centre, third, fourth, escape. Each one drives a smaller pinion on the next, so each turns faster than the last.</p>
      </Beat>
    </Chapter>
  );
}
