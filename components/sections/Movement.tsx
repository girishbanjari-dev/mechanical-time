import { Beat } from "./Beat";
import { Chapter } from "./Chapter";

export function Movement() {
  return (
    <Chapter id="movement" label="Inside the movement">
      <Beat at={0.45}>
        <h2>No battery. A spring.</h2>
        <p>Wound tight, the mainspring wants to open. It pushes the barrel around once every seven hours. Keep scrolling and you let those hours out.</p>
      </Beat>
      <Beat at={1.95} side="right">
        <h2>The gear train carries the push</h2>
        <p>One turn of the barrel becomes 5,040 turns of the escape wheel. Force is traded for speed at every step.</p>
      </Beat>
      <Beat at={3.6}>
        <h2>Left alone, it would race</h2>
        <p>With nothing to hold it back, the train would empty the spring in moments. The pallet fork is there to say no.</p>
      </Beat>
    </Chapter>
  );
}
