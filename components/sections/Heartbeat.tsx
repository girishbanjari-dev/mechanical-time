import { Beat } from "./Beat";
import { Chapter } from "./Chapter";

export function Heartbeat() {
  return (
    <Chapter id="heartbeat" label="The heartbeat of precision">
      <Beat at={0.5}>
        <h2>The part that keeps time</h2>
        <p>A weighted wheel on a hairspring. Push it and it swings back, and every swing takes the same time, large or small.</p>
      </Beat>
      <Beat at={1.95} side="right">
        <h2>One tooth at a time</h2>
        <p>The balance knocks the fork. The fork frees one tooth of the escape wheel, and that tooth pushes back just enough to keep the balance swinging.</p>
      </Beat>
      <Beat at={3.3}>
        <h2>Six beats every second</h2>
        <p>That is the ticking you hear: 21,600 beats an hour, 518,400 a day, each one a ruby stone catching a steel tooth.</p>
      </Beat>
    </Chapter>
  );
}
