import { readFile } from "node:fs/promises";
import path from "node:path";
import Cases, { type CaseView } from "./cases";

export const metadata = { title: "Case 1–10 · CoSQL" };

export default async function Page() {
  const directory = path.join(process.cwd(), "public", "cases");
  const cases: CaseView[] = await Promise.all(Array.from({ length: 10 }, async (_, index) => {
    const file = await readFile(path.join(directory, "case" + (index + 1) + ".json"), "utf8");
    return JSON.parse(file);
  }));
  return <Cases cases={cases} />;
}
