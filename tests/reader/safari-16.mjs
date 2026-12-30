// Takes away what Safari 16.4 does not have, so that code which needs it breaks here and not on a phone.
// Import it before anything else. The years are those of the first Safari that has the thing.
// Syntax cannot be taken away; safari.test.mjs looks for that in the text of the files.

/** @type {[any, string[]][]} */
const NEWER = [
  [AbortSignal, ["any"]], // 17.4
  [Promise, ["withResolvers", "try"]], // 17.4, 18.2
  [Object, ["groupBy"]], [Map, ["groupBy"]], // 17.4
  [Set.prototype, ["union", "intersection", "difference", "symmetricDifference", "isSubsetOf", "isSupersetOf", "isDisjointFrom"]], // 17.0
  [URL, ["canParse", "parse"]], // 17.0, 18.0
  [ArrayBuffer.prototype, ["transfer", "transferToFixedLength"]], // 17.4
  [RegExp, ["escape"]], // 18.2
  [Uint8Array, ["fromBase64", "fromHex"]], [Uint8Array.prototype, ["toBase64", "toHex", "setFromBase64", "setFromHex"]], // 18.2
  [Math, ["f16round", "sumPrecise"]], [Error, ["isError", "captureStackTrace"]], [JSON, ["rawJSON", "isRawJSON"]],
  [Object.getPrototypeOf(Object.getPrototypeOf([].values())), ["map", "filter", "take", "drop", "flatMap", "reduce", "toArray", "forEach", "some", "every", "find"]], // 18.4: matchAll(...).map(...) and the like
  [Response.prototype, ["bytes"]], [Request.prototype, ["bytes"]], [Blob.prototype, ["bytes"]], // 18
  [globalThis, ["Iterator", "Float16Array", "requestIdleCallback", "scheduler"]], // Safari has no requestIdleCallback in any version
];

/** What was there and is gone now, by name. @type {string[]} */
export const gone = [];
const { withResolvers } = Promise;
for (const [holder, names] of NEWER) for (const name of names) if (name in holder && Reflect.deleteProperty(holder, name)) gone.push(name);

// Node's own fetch reads a body with Promise.withResolvers (undici, consumeBody), as no browser does. So in Node it is there for Node, and gone for everybody else.
if (!globalThis.Bun && withResolvers) Object.defineProperty(Promise, "withResolvers", { configurable: true, writable: true, value: /** @this {PromiseConstructor} */ function () {
  const caller = new Error().stack?.split("\n")[2] ?? "";
  if (!caller.includes("node:internal/")) throw new TypeError("Promise.withResolvers is not a function");
  return Reflect.apply(withResolvers, this, []);
} });
