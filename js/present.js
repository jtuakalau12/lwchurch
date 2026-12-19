import { createSync, IDLE_STATE } from "./sync.js";

const screen = document.querySelector("#screen");
const logo = document.querySelector("#logo");
const kicker = document.querySelector("#kicker");
const title = document.querySelector("#title");
const lines = document.querySelector("#lines");
const footer = document.querySelector("#footer");
const sync = createSync("projector");

function render(state) {
  const live = state || IDLE_STATE;
  screen.className = `screen ${live.mode || "logo"}`;
  const textLength = (live.lines || []).join(" ").length;
  screen.dataset.size = textLength > 320 ? "long" : textLength > 150 ? "medium" : "short";
  const showLogo = live.mode === "logo";
  logo.hidden = !showLogo;
  kicker.textContent = live.kicker || "";
  title.textContent = live.mode === "live" || live.mode === "logo" ? live.title || "" : "";
  kicker.hidden = live.mode === "blank" || live.mode === "black";
  title.hidden = !title.textContent;
  lines.replaceChildren();
  if (live.mode === "live") {
    for (const line of live.lines || []) {
      const p = document.createElement("p");
      p.textContent = line;
      lines.append(p);
    }
  }
  footer.textContent = live.mode === "live" ? live.footer || "" : "";
}

sync.onMessage((message) => {
  if (message?.type === "state") {
    render(message.state);
  }
});

render(sync.readState() || IDLE_STATE);
sync.hello();

document.addEventListener("keydown", (event) => {
  if (event.key === "f" || event.key === "F") {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }
});
