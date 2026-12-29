import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { ProviderSession } from "@tensorpass/aiconnect";
import { task } from "./src/engine";
export function apple(variant = "baseline") {
  const proc = spawn("./.native/showing", ["--" + variant]);
  const lines = createInterface({ input: proc.stdout })[Symbol.asyncIterator]();
  proc.stdin.on("error", () => proc.kill());
  proc.on("error", () => proc.kill());
  const model = "Apple Foundation Models";
  const session: ProviderSession = {
    providerId: "apple",
    model,
    async chat(req) {
      req.onStart?.({ model, providerName: "Apple" });
      const last = req.messages.at(-1);
      proc.stdin.write(
        (last?.role === "tool" ? String(last.content) : task) + "\n",
      );
      while (true) {
        const item = await lines.next();
        if (item.done) throw Error("Apple model stopped");
        const { tool, delta, error, ...data } = JSON.parse(item.value);
        if (error) throw Error(error);
        if (delta) {
          req.onText?.(delta);
          continue;
        }
        if (tool === "getAvailability" && "startHour" in data) {
          data.startHour = Number(data.startHour);
          data.endHour = Number(data.endHour);
        }
        if (tool)
          return {
            model,
            finishReason: "toolCalls",
            message: {
              role: "assistant",
              content: "",
              toolCalls: [
                { name: tool, id: crypto.randomUUID(), arguments: data },
              ],
            },
          };
        return {
          model,
          finishReason: "stop",
          message: { role: "assistant", content: JSON.stringify(data) },
        };
      }
    },
  };
  return { session, stop: () => proc.kill() };
}
