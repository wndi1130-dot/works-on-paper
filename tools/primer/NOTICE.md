# Where the primer comes from

`node tools/primer/build.mjs` makes `site/ink/primer.js` from these, in this order, and then refreshes `tests/ink/golden.json`. A primer that differs by one character cannot open sheets printed before, so it does not change after the first sheet is given away.

1. **The challenge's template and examples**, copyright their authors, Apache License 2.0 (`sources/LICENSE`). From https://github.com/cognizant-ai-labs/agentic-web at commit `6d14439f0e3c311e83b48ed84ba0fb6fae1d0fb4`, copied unchanged into `sources/`:
   - `skills/agentify-website/templates/network.hocon`
   - `examples/harbor_tours_agentified/marrow_point_harbor_tours.network.json`
   - `examples/guesthouse_agentified/tidewhistle_guesthouse.network.json`
   - `examples/marrow_point_pizza_agentified/little_oven_pizza.network.json`

   Changes made on the way into the primer: the template is turned from HOCON into JSON, all four are minified, and a line of 60 characters or more that several of them share is kept only in the last one.
2. **Plain word lists** (`words.mjs`), written for this project from general knowledge: common medicine names, words found in US place names, days, months.
3. **Our own standing words**: the two sample networks with `head` and `lines` emptied, so without anything a ward or an office writes. A test checks that none of the samples' lines, names, dates or numbers got in.

Not in it: any text of another participant's network. Those networks were only measured (`bench/ink`), and the choice among orders used nothing from them but the size they came to.
