import { readFile } from "node:fs/promises";
import path from "node:path";
import Studies, { type Entry } from "./studies";

export const metadata = { title: "专项实验记录 · CoSQL" };

export default async function Page() {
  const file = path.join(process.cwd(), "public", "studies", "index.json");
  const index: Entry[] = JSON.parse(await readFile(file, "utf8"));
  return <Studies index={index} />;
}
