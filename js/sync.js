const CHANNEL = "lw-presentation";
const STATE_KEY = "lw-presentation-live";

export function createSync(role) {
  const channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;
  const listeners = new Set();

  function emit(message) {
    for (const listener of listeners) {
      listener(message);
    }
  }

  if (channel) {
    channel.addEventListener("message", (event) => emit(event.data));
  }

  window.addEventListener("storage", (event) => {
    if (event.key === STATE_KEY && event.newValue) {
      try {
        emit({ type: "state", state: JSON.parse(event.newValue) });
      } catch {
        /* ignore bad payloads */
      }
    }
  });

  return {
    role,
    publish(state) {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
      channel?.postMessage({ type: "state", state });
    },
    hello() {
      channel?.postMessage({ type: "hello", role });
    },
    onMessage(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readState() {
      try {
        const raw = localStorage.getItem(STATE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
  };
}

export const IDLE_STATE = {
  mode: "logo",
  kind: "logo",
  kicker: "Living Water Church",
  title: "Welcome",
  lines: [],
  footer: "",
  slideIndex: 0,
  slideCount: 0,
};
