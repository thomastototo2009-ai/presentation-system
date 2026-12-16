# Research summary — voice + assets (2026-12-16)

Source: Codex research steps `codex-voice-research` and `codex-assets-research` in job `gesture-presentation-2026-12-16`. Note: Codex put its full reports into external ChatGPT Space pages instead of returning plain text, so only its summaries are in the job outputs. Headline claims below were independently verified by Muse against official sources on 2026-12-16; anything not listed as verified remains to be checked in Phase 1/2.

## Voice (English, offline, v1)
- Recommended Phase 1 spike order: **Vosk first, Apple Speech second, Chrome explicit on-device recognition third.** Deliberate gesture + spoken prefix to minimise false triggers.
- Vosk verified: offline open-source toolkit, Apache-2.0, small English model ~40 MB (vosk-model-small-en-us-0.15, Apache 2.0), streaming API, reconfigurable vocabulary — fits a small fixed command set. Source: https://github.com/alphacep/vosk-api
- Unverified: M4 Air latency and classroom-distance accuracy for this command set. Phase 1 must measure missed commands, wrong actions, and accidental activations during teaching separately.

## Assets / structure data
- **Haemoglobin:** experimental PDB structures 2DN1 / 2DN2 recommended by Codex. PDB archive data is CC0 1.0 (verified: https://www.rcsb.org/pages/usage-policy). Oxy form may need symmetry expansion to show all four chains (Codex note, verify in Phase 2).
- **Amino-acid sequence:** UniProt P68871 (haemoglobin subunit beta), CC BY 4.0. Note the one-residue difference: UniProt sequence is 147 aa including initiator Met; mature beta chain is 146 aa. Teach this correctly.
- **Human anatomy:** BodyParts3D, CC BY 4.0 with attribution "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International" (verified: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html). Older OBJ headers mention CC BY-SA 2.1 Japan; current licence page states CC BY 4.0 — record both in CREDITS.md and follow CC BY 4.0 attribution.
- **Vessels + red blood cells:** procedural geometry (no licence risk, full art control).
- **DNA:** procedural B-DNA validated against PDB 1BNA (CC0 data).
- **Scientific correction (important):** mature human red blood cells have no nucleus, so transcription cannot be shown inside a circulating red cell. The journey must transition to a developing red blood cell (erythroblast) in bone marrow for the DNA/transcription stage, or frame it as "the instructions were read while this cell was being made". Do not imply transcription happens in mature RBCs.
