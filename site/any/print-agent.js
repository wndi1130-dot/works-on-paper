// <script src="https://works-on-paper.vercel.app/any/print-agent.js" async></script>
// <print-agent network="https://their.site/their_network"></print-agent>
//
// One link that opens the card for this agent in a new tab, ready to print. It loads nothing, stores nothing and tells nobody.
// Without a network it stands for the site it is on. The words between its tags are its label.
// Style it with --print-agent-color, --print-agent-background, --print-agent-border, --print-agent-radius,
// --print-agent-padding and --print-agent-font, or with ::part(link).
(() => {
  if (customElements.get("print-agent")) return;
  const script = /** @type {HTMLScriptElement | null} */ (document.currentScript);
  const page = new URL("./", script?.src || "https://works-on-paper.vercel.app/any/").href;
  const look = new CSSStyleSheet();
  look.replaceSync(`:host{display:inline-block}
:host([hidden]){display:none}
a{display:inline-flex;align-items:center;gap:.6em;box-sizing:border-box;min-height:2.75rem;
padding:var(--print-agent-padding,.4em .9em);border:var(--print-agent-border,1.5px solid currentColor);
border-radius:var(--print-agent-radius,4px);color:var(--print-agent-color,inherit);
background:var(--print-agent-background,transparent);font:var(--print-agent-font,inherit);text-decoration:none}
a::before{content:"";flex:none;width:.75em;height:1.05em;border:.1em solid;
background:linear-gradient(currentColor 0 0) 75% 80%/45% 35% no-repeat}
a:hover{text-decoration:underline;text-underline-offset:.2em}
a:focus-visible{outline:3px solid;outline-offset:2px}`);

  class PrintAgent extends HTMLElement {
    static observedAttributes = ["network"];
    #link = document.createElement("a");
    constructor() {
      super();
      const root = this.attachShadow({ mode: "open", delegatesFocus: true });
      root.adoptedStyleSheets = [look];
      Object.assign(this.#link, { target: "_blank", rel: "noopener noreferrer" });
      this.#link.setAttribute("part", "link");
      const label = document.createElement("slot");
      label.textContent = "Print this agent";
      this.#link.append(label);
      root.append(this.#link);
    }
    connectedCallback() { this.attributeChangedCallback(); }
    attributeChangedCallback() {
      let network = this.getAttribute("network")?.trim() || "/";
      try { network = new URL(network, document.baseURI).href; } catch { /* the page it opens says what is wrong with it */ }
      this.#link.href = `${page}#network=${encodeURIComponent(network)}`;
    }
  }
  customElements.define("print-agent", PrintAgent);
})();
