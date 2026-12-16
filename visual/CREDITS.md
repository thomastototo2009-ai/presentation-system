# Credits: the audience view (`visual/`)

Every external thing this page ships or depends on, with its source and licence.

| What | Where in repo | Source | Licence |
|---|---|---|---|
| Human haemoglobin structure, PDB **2DN1** (biological assembly 1) and files derived from it | `assets/hemoglobin/` | RCSB PDB, https://www.rcsb.org/structure/2DN1 | **CC0 1.0** (wwPDB usage policy). Full record, citation and checksum: [`assets/hemoglobin/CREDITS.md`](assets/hemoglobin/CREDITS.md) |
| Human body: skin, arteries, veins, heart, skeleton (BodyParts3D 4.0, reduced) | `assets/body/` | BodyParts3D, Database Center for Life Science, https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html | **CC BY 4.0. Attribution required:** "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International". Details: [`assets/body/CREDITS.md`](assets/body/CREDITS.md) |
| B-DNA dodecamer, PDB **1BNA** (used to build and validate the procedural helix) | `assets/dna/source/1BNA.cif` | RCSB PDB, https://www.rcsb.org/structure/1BNA | **CC0 1.0**. See [`assets/dna/CREDITS.md`](assets/dna/CREDITS.md) |
| Human β-globin gene and mRNA, NCBI RefSeq **NG_059281.1** and **NM_000518.5** | `assets/dna/source/` | NCBI Nucleotide | NCBI places no restrictions on use (NCBI policy). See [`assets/dna/CREDITS.md`](assets/dna/CREDITS.md) |
| RNA polymerase, ribosome, tRNA, nuclear pore, histones | `assets/machines/` | Made here (stylised; not atomic structures) | Ours. See [`assets/machines/CREDITS.md`](assets/machines/CREDITS.md) |
| Questions Q-B1 to Q-B6 (question text, options and the TAGCCA practice sequence) | `content/questions.json` | Adapted by Thomas from the checkpoint questions in HHMI BioInteractive, "DNA Transcription (Basic Detail)", https://www.biointeractive.org/classroom-resources/dna-transcription-basic-detail | That resource page states: "The resource is licensed under a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International license" (checked 2026-12-16). **Conditions: credit HHMI BioInteractive, non-commercial use only, and the adapted question text is shared under CC BY-NC-SA 4.0.** We use only the teaching points and question text. No HHMI artwork, animation, layout, name or logo appears on screen; HHMI's terms bar using its names or logos in derivative works except as attribution. The page does not separately state terms for the checkpoint questions, so this assumes the resource licence covers them. |
| Questions Q-A1 to Q-A5 | `content/questions.json` | Written by Thomas for this lesson | Thomas's own questions; no external source. |
| three.js r187 (15 files: core build plus the RoomEnvironment and post-processing add-ons) | `vendor/three/` (copied by `tools/vendor-three.mjs`; the licence text is at `vendor/three/LICENSE`) | npm `three@0.187.0`, https://github.com/mrdoob/three.js | MIT |
| puppeteer-core (development only: capture and performance tools, **not shipped**) | `devDependencies` | npm `puppeteer-core@26.2.0` | Apache-2.0 |

**Not used: fonts, images, HDR environment maps, or any 3D model other than BodyParts3D.**

- Type is the Mac's system font (`-apple-system`, SF Pro). Nothing is bundled.
- Lighting reflections come from three.js's procedural `RoomEnvironment`. Nothing is downloaded.
- The blood vessel interior, red blood cells, plasma, bone-marrow cells, nucleus and chromatin are procedural.

## Scientific references behind on-screen values

| On screen | Value used | Reference |
|---|---|---|
| Red blood cell shape and "≈ 8 µm across" | Diameter 7.82 µm; thickness T(r) = √(1−ρ²)(0.81 + 7.83ρ² − 4.39ρ⁴) µm | Evans E., Fung Y.-C. (1972). Improved measurements of the erythrocyte geometry. *Microvascular Research* 4(4):335–347. doi:10.1016/0026-2862(72)90069-6 |
| "≈ 280 million in every red blood cell" | Mean corpuscular haemoglobin ≈ 30 pg ÷ 64.5 kDa per tetramer ≈ 2.8 × 10⁸ | Arithmetic from standard values (normal MCH 27–33 pg, which gives 2.5–3.1 × 10⁸). The often-quoted "270 million" sits inside this range. **Thomas to confirm which figure he wants to teach.** |
| Peptide spacing in the bead chain | 3.8 Å between consecutive Cα atoms | Standard trans-peptide geometry. Consistent with the 2DN1 model. |
| Blood-flow speed profile | Fastest on the vessel axis, slowest at the wall (Poiseuille) | Qualitative only. Speeds are slowed down for viewing. |
| "About 5 litres of blood" | 5 L (adult, typical range 4.5–5.5 L) | Standard physiology value (≈ 7 % of body mass for a 70 kg adult). **Thomas to confirm the wording.** |
| Erythroblast still has a nucleus; mature red cell has none | Nucleus expelled at the orthochromatic erythroblast stage, in bone marrow | Standard haematology. The journey shows transcription only in the erythroblast, never in a circulating red cell. |
| DNA helix geometry | 3.335 Å rise, 35.2° twist, 10.2 bp/turn, right-handed | Measured from PDB 1BNA. See `assets/dna/CREDITS.md`. |
| Base pairing, U in RNA, codons, AUG = Met start | A–T, C–G; U replaces T; 3 nt per codon | Genetic code (standard table) |
| β-globin gene, mRNA and protein | HBB on chromosome 11 (11p15.4); 146-residue mature β chain | NCBI RefSeq NG_059281.1 and NM_000518.5; agrees with PDB 2DN1 |
| Sickle-cell mutation | β6 Glu → Val, codon GAG → GTG | Ingram V.M. (1957). *Nature* 180:326–328 |
