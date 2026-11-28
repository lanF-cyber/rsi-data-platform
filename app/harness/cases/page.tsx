import { readFile } from "node:fs/promises";
import path from "node:path";
import Cases, { type CaseView } from "./cases";

export const metadata = { title: "多轮查询案例 · CoSQL" };

export default async function Page() {
  const directory = path.join(process.cwd(), "public", "cases");
  const index: number[] = JSON.parse(await readFile(path.join(directory, "index.json"), "utf8"));
  const cases: CaseView[] = await Promise.all(index.map(async number => {
    const file = await readFile(path.join(directory, "case" + number + ".json"), "utf8");
    return JSON.parse(file);
  }));
  return <Cases cases={cases} />;
}
