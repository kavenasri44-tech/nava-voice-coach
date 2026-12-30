# Chatterbox Persian narration (test)

Zero-shot Persian TTS: Chatterbox Multilingual + `ramin-mahmoodi/Chatterbox-Persian-Expressive` (both MIT). See `NOTICE.md` for licences and credits.
**Not wired into youtube-daily / instagram-daily / radio-daily.** Kave must approve the voice first.

## Run on GitHub
Actions → *tts-chatterbox-test* → Run workflow → date (e.g. `2027-01-06`), voice (`auto` picks male for sedasaz/parvaz/navasaz), max_scenes.
The artifact holds `narration.mp3` (−16 LUFS), per-scene WAVs and `report.json` (timings, CPU seconds per minute of audio).
Weights (~3.2 GB) download from Hugging Face on the first run and are cached with `actions/cache`.

## Run locally
```bash
pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu
pip install -r scripts/tts-chatterbox/requirements.txt
python scripts/tts-chatterbox/render.py --date 2027-01-06 --out out
python scripts/tts-chatterbox/render.py --text "گَلو را با آب ولرم گرم نگه دارید." --voice female --out out
```
Needs ~5 GB RAM. Pause plan: 0.20 s «،» / 0.45 s sentence or hemistich / 0.60 s scene end. Words in `content/youtube/pronunciations.json` are substituted before synthesis (the model reads harakat: شُل, گَلو). Settings: exaggeration 0.40, cfg 0.5, temperature 0.58, repetition_penalty 1.6, language_id=None.

Still required before publishing: the tts-check Whisper gate and Kave's approval.
