# Credits: DNA geometry and β-globin sequences (`assets/dna/`)

## 1. B-DNA geometry, validated against PDB 1BNA

| | |
|---|---|
| Entry | **1BNA**, "Structure of a B-DNA dodecamer: conformation and dynamics" (CGCGAATTCGCG, the Dickerson–Drew dodecamer) |
| Method / resolution | X-ray diffraction, 1.9 Å |
| File | `source/1BNA.cif`, downloaded from https://files.rcsb.org/download/1BNA.cif on 2026-12-16 |
| SHA-256 | `76d550f32963de46f4f3c63caacb530f91a24f333fbc4312766d240b14e8cf30` |
| Citation | Drew H.R., Wing R.M., Takano T., Broka C., Tanaka S., Itakura K., Dickerson R.E. (1981). Structure of a B-DNA dodecamer: conformation and dynamics. *PNAS* 78(4):2179–2183. doi:10.1073/pnas.78.4.2179. PMID 6941276 |
| Licence | **CC0 1.0**, under the wwPDB usage policy (https://www.wwpdb.org/about/usage-policies), the same policy as 2DN1 (see `../hemoglobin/CREDITS.md`) |

**How it is used.** The helix on screen is **procedural**. `tools/build-dna.mjs` measures a template from 1BNA:

1. Fit the helix axis by PCA through the C1′ midpoints of the central 10 base pairs.
2. Measure the rise and twist.
3. Record the cylindrical coordinates of P, C1′ and the base edge for each strand.

The page then generates DNA of any length along any curve from that template.

| Measured from 1BNA (central 10 bp) | Value |
|---|---|
| Rise per base pair | 3.335 Å (SD 0.41) |
| Twist per base pair | 35.23° (SD 4.4°), which gives **10.22 bp per turn**, right-handed |
| Phosphate radius | 9.03 Å |
| Minor groove width | mean 6.6 Å, minimum 3.1 Å (narrow at the AATT centre, as published) |
| **Validation:** template rebuilt on 1BNA's own axis vs the crystal, 40 P and C1′ atoms | **RMSD 1.27 Å** |

The build exits with an error if any of these checks fails.

## 2. Human β-globin (HBB) sequences, from NCBI RefSeq

| Record | Used for | File | SHA-256 |
|---|---|---|---|
| **NG_059281.1** (RefSeqGene, HBB) | The genomic DNA on screen: a 680 bp window at positions 4571..5250 (promoter, transcription start, exon 1 and the start of intron 1). TSS at window index 430; ATG at 480. | `source/NG_059281.gb` | `3c8ad9f8a369ffba4ef930850e876e56f45e978b37e05b84cd8e6240f1b6f02b` |
| **NM_000518.5** (HBB mRNA) | The mRNA on screen: 628 nt, CDS from index 50 | `source/NM_000518.gb` | `c114b998f526a13ce7029a484f7d2679de9bc9f50a533d6e86ce5e644ca6c5d9` |

Both records were downloaded on 2026-12-16 from NCBI E-utilities:
`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=nuccore&id=<accession>&rettype=gb&retmode=text`.

**Terms.** The NCBI policy (https://www.ncbi.nlm.nih.gov/home/about/policies/) says:

> "NCBI itself places no restrictions on the use or distribution of the data contained therein."

It adds that original submitters may claim rights. RefSeq records are curated by NCBI staff, and these sequences are the standard human reference.

**Checks done by the build** (it fails if any of them breaks):

- The NM_000518.5 CDS translates to Met + the 146-residue β chain of PDB **2DN1** + a stop codon.
- That translation equals the record's own `/translation` qualifier.
- The exons of NG_059281.1, spliced together, equal the NM_000518.5 mRNA.

**Checked by hand** on 2026-12-16 (not part of the build): the sickle-cell change shown on screen is at the right place in this CDS. The CDS reads ATG GTG CAT CTG ACT CCT **GAG** GAG… (M V H L T P **E** E). So, counting the mature chain without Met, codon 6 is GAG = Glu6, and GTG would give Val.

## Output

`dna.json` contains the helix parameters, the template, the validation numbers and the gene data (genomic window, mRNA, CDS start and protein).

Rebuild with:

```
npm run build:dna
```
