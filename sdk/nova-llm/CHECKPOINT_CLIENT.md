# NOVA neural checkpoint bridge (research alpha)

The July NOVA family harness and existing SDK remain distinct from learned checkpoints. This additive adapter requires an explicitly selected native CPU checkpoint, local server, bearer token, exact model ID and SHA256. No procedural fallback or external inference is used. It does not grant tool authority.

With the AURO source and exact checkpoint installed, launch `hosted_chat.py` as documented in [the AURO lane](https://github.com/ItsNotAILABS/Auro14B/pull/105). Then in Node:
```js
import {CheckpointClient} from './src/checkpoint-client.mjs';
const client = new CheckpointClient({
  url: 'http://127.0.0.1:7860',
  token: process.env.AURO_ACCESS_TOKEN,
  origin: process.env.AURO_PUBLIC_ORIGIN,
  modelId: 'NOVA-MINI-25M-Recovery-v1',
  sha256: 'c6a003a88605693868fd66bd757ee29970961c18d1aba1d296da22088ee1699a'
});
const result = await client.chat('What is a backup?', {maxTokens:12});
console.log(result.answer);
```
Use Node 20+; `node --test sdk/nova-llm/src/checkpoint-client.test.mjs`. Tests exercise actual loopback authentication and a wrong-identity fixture; the linked real inference receipt is independent. The client verifies response identity, not semantic correctness or cryptographic remote attestation. The NOVAMINI candidate is an AURO-derived research checkpoint, not recovered July weights. The original Medina-Native 14B target remains unverified.
