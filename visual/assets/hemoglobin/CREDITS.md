# Credits — haemoglobin structure

## Source structure: PDB 2DN1 (human oxy-haemoglobin)

| | |
|---|---|
| Entry | **2DN1**, "1.25A resolution crystal structure of human hemoglobin in the oxy form" |
| Method / resolution | X-ray diffraction, 1.25 Å |
| File used | `source/2DN1-assembly1.cif`, biological assembly 1 (the tetramer, made from the deposited αβ half by operators 1,2) |
| Downloaded from | https://files.rcsb.org/download/2DN1-assembly1.cif, on 2026-12-16 |
| SHA-256 of the file as downloaded | `70cf90528f2fcbad06e1a0afd3e22180bc2fdfd9b8b0969927169bccc93b494d` |
| Entry released / last revised | 2006-05-09 / 2026-08-12 (RCSB metadata, checked 2026-12-16) |
| Primary citation | Park S.-Y., Yokoyama T., Shibayama N., Shiro Y., Tame J.R.H. (2006). 1.25 Å resolution crystal structures of human haemoglobin in the oxy, deoxy and carbonmonoxy forms. *J. Mol. Biol.* 360:690–701. doi:10.1016/j.jmb.2006.05.036. PubMed 16765986 |

### Licence: CC0 1.0 (public domain dedication)

Verified on 2026-12-16 against the policy pages themselves:

- wwPDB, https://www.wwpdb.org/about/usage-policies: "Data files contained in the PDB archive are available under the CC0 1.0 Universal (CC0 1.0) Public Domain Dedication."
- RCSB PDB, https://www.rcsb.org/pages/usage-policy: restates the same CC0 policy, and adds "All data provided by RCSB PDB programmatic APIs are available under the same license."
- Attribution is not required, but both pages encourage it: "Users of PDB data are encouraged to attribute the original authors of the PDB structure data where possible." The citation above is that attribution. Any credits slide should name the PDB ID and the authors.
- No warranty: "wwPDB makes no warranties about the work, and disclaims liability for all uses of the work".

## Derived files (made in this repo from the file above)

- `hb-2dn1.json` and `hb-2dn1.bin` are produced by `visual/tools/build-hemoglobin.mjs`. They contain:
  - smooth molecular surfaces: one whole-tetramer surface and one surface per chain;
  - Cα traces, sequences and helix ranges;
  - haem atoms and bonds, and the bound O₂.
- All coordinates come from the deposited model. Surfaces are a Gaussian envelope of heavy atoms, extracted by marching cubes; ambient occlusion is baked from atom burial. Rebuilding gives byte-identical output.
- Sequences come from the entry's own `entity_poly` records: α chain 141 residues, β chain 146. Val-1 of each chain is **not resolved** in the crystal, so it has no coordinates. The sequence view places it one Cα step (3.8 Å) beyond residue 2, and it appears only once the chain is laid out as a line.
- Each haem is assigned to the chain whose proximal histidine binds its iron. The Fe–NE2 distances are 2.06–2.07 Å, as expected.

No UniProt data is used, because the sequence comes from the PDB entry itself.
