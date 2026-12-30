# Narration gate (tts-check)

Studio Nava teaches speaking and singing, so its own narration has to be exact. Both
publishers (`scripts/youtube/publish.mjs`, `scripts/radio/publish-episode.mjs`) call this gate
after voicing and **before** anything is rendered, mixed or uploaded. Any failure stops the run.

1. **Homographs** (`homographs.json`, checked in `gate.mjs`): a word that is written the same but
   read differently (رو rū/raw, گل gol/gel, مرد mard/mord, نی ney/ni, کشتی kashti/koshti ...) must
   reach the voice with its reading written inline (رَو، گُل، مُرد ...). Unvocalized = fail.
   `poemOnly` words are only checked in poem lines; `notHomographs` are derived words with one reading.
   Never "fix" a homograph in `content/*/pronunciations.json`: one global spelling misreads other lines.
2. **Whisper round-trip** (`verify.py`): every voiced line is transcribed back with faster-whisper
   (`large-v3-turbo`, Persian) and compared word by word with the text sent to the voice
   (harakat removed; same-sounding letters, ZWNJ/spacing, ezafe, liaison and tanvin folded).
   Any other difference fails. Report: `build/<youtube|radio>/tts-verify.json` (what was heard per line).
   Lines are checked in ~26 s windows for speed; a failing line is re-checked on its own.

`allowlist.json` holds the few whisper spellings seen on master human reciters (not voice errors).
A package can carry `"ttsAccept": [{"source": "…", "heard": "…"}]` only after a person listened
and confirmed the word is said right.

Limits: whisper cannot hear a wrong short vowel (Persian does not write it) and it leans toward
frequent words (it writes «بگذارد» for a correct «بگذرد» on every voice we tried), so the gate
catches wrong words, dropped or added syllables and colloquial forms, and homographs cover vowels.
Measured false-alarm rate on human recitations of Hafez 255 (Ganjoor): Zandi 4 chunks / 172 words,
Farahandouz 12 / 172 (old recording).

Install: `pip install faster-whisper==1.2.1` (workflows do this and cache the model).
`TTS_VERIFY=off` skips step 2 for local debugging only; it is refused when publishing.
