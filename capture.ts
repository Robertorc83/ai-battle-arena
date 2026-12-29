import { app } from "./server";
import { apple } from "./apple";
import { execute, read, grade, type Run } from "./src/engine";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const addr = server.address();
if (!addr || typeof addr === "string") throw Error("Cannot open server");
const variants = [
  ["baseline", "recording"],
  ["check", "checked"],
  ["window", "window"],
];
try {
  for (const [variant, file] of variants) {
    const runs: Run[] = [];
    for (const allow of [true, false]) {
      const { session, stop } = apple(variant);
      const run: Run = {
        name: session.model,
        live: true,
        source: "apple",
        events: [],
      };
      try {
        await execute({
          run,
          session,
          signal: new AbortController().signal,
          base: "http://127.0.0.1:" + addr.port + "/api/",
          ask: async () => allow,
          notify: () => {
            const e = run.events.at(-1)!;
            if (e.type === "text") process.stdout.write(String(e.value));
            else console.log(e.type, e.value);
          },
        });
        if (!read(run, "done")) throw Error("Incomplete run");
        console.log(grade(run));
        runs.push(run);
      } finally {
        stop();
      }
    }
    await writeFile(
      "src/" + file + ".json",
      JSON.stringify(runs, null, 2) + "\n",
    );
  }
} finally {
  server.close();
}
