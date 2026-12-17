# Credits: molecular machines (`assets/machines/`)

**These are stylised shapes, not atomic structures.** No external data is used.

`tools/build-machines.mjs` makes every shape here from simple signed-distance outlines, using a fixed random seed:

1. Fill the outline with a bead cloud.
2. Wrap the beads in a Gaussian "blobby" surface.
3. Extract the surface by marching cubes.
4. Bake ambient occlusion.

This gives the same glossy, protein-like surface as the real haemoglobin. The overall size of each shape is correct for its molecule, but its internal detail is invented.

| Shape | Approximate real size it is built to | Functional features modelled |
|---|---|---|
| RNA polymerase II | ≈ 150 Å across | DNA cleft, active site, RNA exit channel |
| Ribosome, small and large subunits | ≈ 250 Å across together | mRNA groove, E/P/A sites one codon apart, peptidyl-transferase centre, exit tunnel |
| tRNA | ≈ 70 Å L-shape | Anticodon at one end, CCA end carrying the amino acid at the other |
| Nuclear pore complex | ≈ 1,000 Å ring, eight-fold | Central channel |
| Histone octamer | ≈ 65 Å disc | DNA wraps around it ≈ 1.7 turns |
| Transcription factors (two shapes) | TATA-box saddle ≈ 70 Å; smaller sequence-specific factor ≈ 50 Å | Each sits astride the helix through a DNA channel. They are placed on the real HBB promoter boxes: CACCC, CCAAT and TATA |

Rebuild with `npm run build:machines`. The output is byte-identical on each rebuild.

**Why not real structures?** Atomic models exist under CC0 (for example the RNA polymerase II elongation complex and 80S ribosome entries in the PDB). But at keynote distance they would add megabytes and visual noise without teaching more. If Thomas wants real structures for any of these, they can be swapped in with the same pipeline as 2DN1.
