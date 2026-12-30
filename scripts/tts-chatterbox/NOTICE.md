# Licences and credits — Chatterbox Persian test engine

Nothing here is committed as model weights; the workflow downloads them from Hugging Face at run time (pinned revisions).

| Part | Source | Licence | Notes |
|---|---|---|---|
| Chatterbox Multilingual code + base weights (ve, s3gen, tokenizer) | https://github.com/resemble-ai/chatterbox · https://huggingface.co/ResembleAI/chatterbox @ `5bb1f6e` | MIT (Copyright (c) 2025 Resemble AI) | Outputs carry Resemble's Perth implicit watermark when the native lib is available (x86 runner); harmless, keep it. |
| Persian T3 checkpoint `t3_fa_expressive.safetensors` | https://huggingface.co/ramin-mahmoodi/Chatterbox-Persian-Expressive @ `db2ce32` | MIT (Copyright (c) 2026 Ramin Mahmoodi) | The repo was briefly CC-BY-NC-4.0 (2026-11-18) and switched back to MIT on 2026-11-26; we pin the MIT revision. Model card says training used ~465 h incl. Mana-TTS, conversational speech, and DNSMOS-filtered Persian YouTube/cinema dialogue — the data provenance is the author's responsibility, but it is a residual risk worth knowing. |
| `persian_tts_engine.py` runtime fixes (repetition guard 2→6 tokens, Persian «؟» in punc_norm) | same HF repo | MIT | Re-implemented in `render.py`. |
| `ref_female_tinyava_mana.wav` (7 s reference) | Generated with tiny-ava v2 voice `mana` (https://huggingface.co/mallahyari/tiny-ava) | CC-BY-4.0 weights, Apache-2.0 code | Credit: "Powered by tiny-ava (Mehdi Allahyari / OncillaAI)". Mana voice comes from the ManaTTS dataset (CC0). |
| `ref_male_piper_ganji_adabi.wav` (8.6 s reference) | Generated with Piper voice fa_IR-ganji_adabi-medium (https://huggingface.co/rhasspy/piper-voices) | Voice dataset CC0 (https://tts.datacula.com/); piper-voices MIT | Synthetic reference, so the cloned male voice inherits some of its flatness. |

Never use ElevenLabs (or any other non-commercial / paid-engine) audio as a cloning reference.

Suggested credit line in video descriptions: «صدا: Chatterbox (Resemble AI, MIT) + Persian checkpoint by Ramin Mahmoodi (MIT)».
