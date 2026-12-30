// The sheets' tools for a caller that has no paper: the published networks, and other agents' sites.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sample } from "./page.mjs";
import { claimed, publishedActions } from "../../site/published.js";
import { checkSchema } from "../../site/runtime/actions.js";

const actions = new Map((await publishedActions(async (name) => sample(`${name}.network`))).map((action) => [action.name, action]));
const check = (args) => actions.get("check_limit").execute(args);

test("one set of tools for both sheets, in schemas the runtime takes", () => {
  assert.deepEqual([...actions.keys()], ["doses_at", "check_limit", "call_line"]);
  for (const { inputSchema } of actions.values()) checkSchema(inputSchema);
  assert.deepEqual(check({ what: "weight", amounts: [{ amount: 1.5, unit: "kg" }], over: "since yesterday" }).line, 9);
  assert.deepEqual(check({ what: "power-out", over: "5 hours" }).line, 2);
  assert.deepEqual(actions.get("doses_at").execute({ slot: "bedtime" }).lines, [2, 4]);
});

test("a field left out as null is left out", () => {
  const empty = { amounts: null, was: null, is: null, unit: null, over: null, since: null };
  assert.equal(claimed({ what: "weight", ...empty }), "");
  assert.deepEqual([check({ what: "power-out", ...empty, over: "5 hours" }).passed, check({ what: "weight", ...empty, amounts: [{ amount: 1.5, unit: "kg" }], over: "since yesterday" }).passed], [true, true]);
  assert.equal(check({ what: "weight", ...empty, was: 80, is: 82, unit: "kg", over: "since yesterday" }).passed, true);
  assert.equal(check({ what: "insulin-temp", ...empty, amounts: [{ amount: 90, unit: "" }] }).passed, true);
  assert.equal(check({ what: "weight", ...empty }).reason, "need-amount");
});

test("something no sheet has a limit for is answered, not left hanging", () => {
  for (const args of [{ what: "blood-pressure", amounts: [{ amount: 150 }] }, {}, undefined, null]) {
    const said = check(args);
    assert.deepEqual([said.ok, said.reason, typeof said.next], [false, "no-limit", "string"], JSON.stringify(args));
  }
  for (const args of [{ sheet: "nobody", line: 1 }, {}, undefined]) assert.equal(actions.get("call_line").execute(args).ok, false);
});
