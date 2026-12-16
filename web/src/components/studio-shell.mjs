// Shared by the Next pages and the static games. Run node scripts/sync-game-navigation.mjs
// after editing. The static pages serve the same navigation even with JavaScript disabled.
import { createElement as h } from "react";

const links = [
  ["Home", "/"],
  ["Games", "/games"],
  ["Music", "/music"],
  ["Downloads", "/music#downloads"],
  ["About", "/#studio"],
];

function wordmark() {
  return h("a", { className: "pv-wordmark", href: "/", "aria-label": "PulseVerse home" }, "PulseVerse");
}

function navigation(name, section) {
  return h("nav", { "aria-label": name }, links.map(([label, href]) =>
    h("a", { key: href, href, "aria-current": section === label ? "page" : undefined }, label)
  ));
}

export function StudioHeader({ section }) {
  return h("header", { className: "pv-header" },
    h("div", { className: "pv-bar" },
      wordmark(),
      navigation("Main", section),
      h("a", { className: "pv-contact", href: "mailto:support@pulseverse.app" }, "Contact us"),
    )
  );
}

export function StudioFooter() {
  return h("footer", { className: "pv-footer" },
    h("div", { className: "pv-bar" },
      wordmark(),
      navigation("Footer"),
      h("a", { className: "pv-top", href: "#main-content" }, "Back to top ↑"),
    )
  );
}
