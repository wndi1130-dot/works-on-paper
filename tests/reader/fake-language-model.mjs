// A stand-in for Chrome's LanguageModel with the parts device.js uses. It checks that every
// reply fits the schema it was given, as the real one does.
export class FakeLanguageModel {
  /** @param {(prompt: string, schema: any) => any} reply */
  constructor(reply) { this.reply = reply; this.state = "available"; this.made = 0; this.open = 0; this.failing = 0; this.slow = 0; }
  async availability() { return this.state; }
  async create() {
    this.made++;
    if (this.failing-- > 0) throw new Error("The stand-in could not start.");
    if (this.slow) await new Promise((done) => setTimeout(done, this.slow));
    return this.#session();
  }
  #session() {
    this.open++;
    let closed = false;
    return {
      clone: async () => { await null; if (closed) throw new Error("The session is closed."); return this.#session(); },
      destroy: () => { if (!closed) this.open--; closed = true; },
      prompt: async (text, { responseConstraint: schema }) => {
        const value = this.reply(text, schema);
        const fits = (schema.anyOf || [schema]).some((one) => one.required.every((key) => key in value) && Object.keys(value).every((key) => key in one.properties) && (!value.tool || one.properties.tool.enum.includes(value.tool)));
        if (!fits) throw new Error(`The stand-in's reply does not fit: ${JSON.stringify(value)}`);
        return JSON.stringify(value);
      },
    };
  }
}
