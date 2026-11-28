import Canvas from "./canvas";
import type { Graph, Receipt } from "./flow";
import turns from "./turns.json";
import saved from "./saved.json";

export default function Page() {
  return <Canvas turns={turns} saved={saved as {name: string; canvas: Graph; receipt: Receipt}[]} />;
}
