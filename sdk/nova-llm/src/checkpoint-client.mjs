/** Explicit, local checkpoint client. No hidden provider or procedural fallback. */
export class CheckpointClient {
  #url; #token; #id; #sha; #origin;
  constructor({url, token, modelId, sha256, origin}) {
    const u = new URL(url);
    if (u.protocol !== 'http:' || u.hostname !== '127.0.0.1' || u.username || u.password || u.pathname !== '/' || u.search || u.hash || !u.port) throw new Error('Explicit loopback HTTP endpoint required');
    if (!/^[A-Za-z0-9_-]{32,}$/.test(token) || typeof modelId !== 'string' || !modelId || !/^[a-f0-9]{64}$/.test(sha256)) throw new Error('Token and checkpoint identity required');
    const o = new URL(origin);
    if (!['http:', 'https:'].includes(o.protocol) || o.origin !== origin) throw new Error('Exact server origin required');
    this.#url = u.origin; this.#token = token; this.#id = modelId; this.#sha = sha256; this.#origin = origin;
  }
  #check(m) {
    if (m?.model_id !== this.#id || m?.checkpoint_sha256 !== this.#sha || m?.device !== 'cpu') throw new Error('Checkpoint identity mismatch');
    return m;
  }
  async #request(path, body) {
    const response = await fetch(this.#url + path, {method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(120000), headers: {Authorization: 'Bearer ' + this.#token, Origin: this.#origin, 'Content-Type': 'application/json'}, ...(body ? {body: JSON.stringify(body)} : {})});
    if (!response.ok) throw new Error('Checkpoint endpoint unavailable: HTTP ' + response.status);
    return response.json();
  }
  async model() { return this.#check(await this.#request('/api/model')); }
  async chat(question, {history = [], maxTokens = 64} = {}) {
    if (typeof question !== 'string' || !question.trim() || Buffer.byteLength(question) > 2048 || !Array.isArray(history) || history.length > 6 || !Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 64) throw new Error('Invalid chat bounds');
    await this.model();
    const answer = await this.#request('/api/chat', {question, history, max_tokens: maxTokens});
    this.#check(answer.model);
    if (typeof answer.answer !== 'string' || !Number.isInteger(answer.generated_tokens) || answer.generated_tokens < 1 || answer.generated_tokens > maxTokens) throw new Error('Invalid generation receipt');
    return {...answer, verified: false};
  }
}
