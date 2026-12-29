import type { ProviderSession } from "@tensorpass/aiconnect";
export function localModel(variant: string) {
  const id = crypto.randomUUID();
  const model = "Apple Foundation Models";
  const send = (body: object, signal?: AbortSignal) =>
    fetch("/apple", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, variant, ...body }),
      signal,
    });
  const session: ProviderSession = {
    providerId: "apple",
    model,
    async chat(req) {
      const last = req.messages.at(-1);
      const res = await send(
        { reply: last?.role === "tool" ? last.content : undefined },
        req.signal,
      );
      if (!res.ok || !res.body)
        throw Error("Local session expired or in use. Reset and try again.");
      req.onStart?.({ providerName: "Apple", model });
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) throw Error("Interrupted local stream");
        const lines = (pending + value).split("\n");
        pending = lines.pop()!;
        for (const line of lines) {
          const { delta, result, error } = JSON.parse(line);
          if (error) throw Error(error);
          if (delta) req.onText?.(delta);
          if (result) return result;
        }
      }
    },
  };
  return { session, close: () => send({ close: true }).catch(() => {}) };
}
