import type { ConnectionState } from "@tensorpass/aiconnect";

// Never substitute a connected account when a visitor requests free inference.
export function freeSession(state: ConnectionState) {
  if (state.status === "connected")
    throw Error(
      "An account is connected. Free answers are for visitors without an active account. No request sent.",
    );
  if (state.status !== "noWallet" || !state.free?.session) {
    const reason = state.status === "noWallet" ? state.free?.ended : undefined;
    throw Error(
      reason
        ? "Free answers unavailable (" + reason + ")."
        : "No free session offered. Use a supported browser without an active wallet.",
    );
  }
  return state.free.session;
}
