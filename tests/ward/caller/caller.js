// A small stand-in for the paper's reader: the unmodified runtime, one agent, one partner.
import { Engine } from "/runtime/engine.js";

const engine = new Engine({ originUrl: location.origin, sandboxWorkerUrl: "/runtime/sandbox-worker.js" });
window.cards = [];
window.answer = "decline";
engine.onConsent = async (info) => { window.cards.push({ label: info.peerLabel, host: info.peerOrigin, request: info.requestText }); return window.answer; };
await engine.loadTop();
window.ask = async (text, slyData) => (await engine.runTurn(text, { slyData })).text;
document.querySelector("#state").textContent = "ready";
