# Credits — visual slice (`visual/`)

Every external thing this slice ships or depends on, with its source and licence.

| What | Where in repo | Source | Licence |
|---|---|---|---|
| Human haemoglobin structure, PDB **2DN1** (biological assembly 1) and files derived from it | `assets/hemoglobin/` | RCSB PDB, https://www.rcsb.org/structure/2DN1 | **CC0 1.0** (wwPDB usage policy). Full record, citation and checksum: [`assets/hemoglobin/CREDITS.md`](assets/hemoglobin/CREDITS.md) |
| three.js r187 (15 files: core build plus the RoomEnvironment and post-processing add-ons) | `vendor/three/` (copied by `tools/vendor-three.mjs`; the licence text is at `vendor/three/LICENSE`) | npm `three@0.187.0`, https://github.com/mrdoob/three.js | MIT |
| puppeteer-core (development only: capture and performance tools, **not shipped**) | `devDependencies` | npm `puppeteer-core@26.2.0` | Apache-2.0 |

**Not used: fonts, images, HDR environment maps or 3D models from elsewhere.**

- Type is the Mac's system font (`-apple-system`, SF Pro). Nothing is bundled.
- Lighting reflections come from three.js's procedural `RoomEnvironment`. Nothing is downloaded.
- Blood vessel, red blood cells and plasma are procedural.

## Scientific references behind on-screen values

| On screen | Value used | Reference |
|---|---|---|
| Red blood cell shape and "≈ 8 µm across" | Diameter 7.82 µm; thickness T(r) = √(1−ρ²)(0.81 + 7.83ρ² − 4.39ρ⁴) µm | Evans E., Fung Y.-C. (1972). Improved measurements of the erythrocyte geometry. *Microvascular Research* 4(4):335–347. doi:10.1016/0026-2862(72)90069-6 |
| "≈ 280 million in every red blood cell" | Mean corpuscular haemoglobin ≈ 30 pg ÷ 64.5 kDa per tetramer ≈ 2.8 × 10⁸ | Arithmetic from standard values (normal MCH 27–33 pg, which gives 2.5–3.1 × 10⁸). The often-quoted "270 million" sits inside this range. **Thomas to confirm which figure he wants to teach.** |
| Peptide spacing in the bead chain | 3.8 Å between consecutive Cα atoms | Standard trans-peptide geometry. Consistent with the 2DN1 model. |
| Blood-flow speed profile | Fastest on the vessel axis, slowest at the wall (Poiseuille) | Qualitative only. Speeds are slowed down for viewing. |
