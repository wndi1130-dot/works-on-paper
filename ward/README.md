# The ward desk

The website of Ward 5 West at Marrow Point General, a made-up hospital. It is an agent site of
its own, on its own origin. A sheet from Works on Paper can ask it, once the visitor agrees,
whether the sheet is still current, and for a call back. Nobody calls: requests stay in the
visitor's browser.

- **Agents** (`ward_desk.hocon`): `ward_desk` talks to people, `sheet_registry` alone says whether
  a sheet is current, `callback_clerk` alone can ask for a call.
- **Shared with other sites** (`bridge/`): the reads `check_sheet` and `callback_slots`, and the
  write `ask_for_call`, which opens the ward's own window. Callers are listed in
  `bridge/bridge-actions.js`. A name sent as private context (`patient_name`) goes to that window
  and to no model.
- **Before publishing:** put the hospital's real public key in `paper-keys.json` and delete its
  `note`. The key there now is a stand-in.
- **AI:** the assistant sends messages and page data to the provider the visitor picks. The
  providers a browser may reach are listed in `vercel.json`, under `connect-src`.

After a change to `ward_desk.hocon` or `agent-manifest.json`, build with the agentify-website
skill, from this folder. Never edit `runtime/` or the files the build writes.

    node SKILL_DIR/scripts/build_network.mjs ward_desk.hocon --manifest agent-manifest.json
    node --test "../tests/ward/*.test.mjs"
