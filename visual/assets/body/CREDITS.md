# Credits: human body model (`assets/body/`)

## Source: BodyParts3D release 4.0

| | |
|---|---|
| Database | **BodyParts3D**, Database Center for Life Science (DBCLS), Japan. Distributed by the NBDC Life Science Database Archive. |
| Page and licence text | https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html (section 3, "License, Last updated: 2025/02/25"; read on 2026-12-16) |
| File used | `partof_BP3D_4.0_obj_99.zip`: the PART-OF tree, Wavefront OBJ, 99 % polygon reduction, 1,258 element meshes |
| Downloaded from | https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip, on 2026-12-16 |
| Size and SHA-256 of the zip | 64,785,437 bytes (matches the server's Content-Length); `1fba9424c85fafa28ccebf939fd4a6b36cce216f51ae5936f790b0419cccee11` |
| Parts lists used | `partof_parts_list_e.txt` and `partof_element_parts.txt`, from the same directory |
| Literature | Mitsuhashi N., Fujieda K., Tamura T., Kawamoto S., Takagi T., Okubo K. (2009). BodyParts3D: 3D structure database for anatomical concepts. *Nucleic Acids Res.* 37 (Database issue): D782–D785. PMID 18835852 |

### Licence: CC BY 4.0

README section 3 says:

> "The license for this database is specified in the Creative Commons Attribution 4.0
> International. If you use data from this database, please be sure attribute this database
> as follows: "BodyParts3D, © The Database Center for Life Science licensed under CC
> Attribution 4.0 International"."

It also allows the archive to be redistributed and derivative works to be distributed, provided that the attribution is given. Licence deed: https://creativecommons.org/licenses/by/4.0/

**Required attribution.** Use this wording, unchanged, on the end-credits slide and anywhere the model is shown outside the live page:

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

The same string is stored in `body.json` (`source`), so it travels with the data.

**Note on older wording.**

- Each OBJ header still says "Please refer to the following page for license information: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html". That page now returns **404**. A copy of the 404 response was checked on 2026-12-16.
- Older releases of BodyParts3D were published under CC BY-SA 2.1 JP.
- The update history in the README ("2025/02/27 'License' is updated") shows that the licence was changed to CC BY 4.0.
- We follow the current licence. If Thomas wants extra certainty for a public event, the contact address in README section 6 can confirm it.

## What is used (FMA concepts from the PART-OF tree)

| Layer | FMA concept | BodyParts3D id | Reduction grid | Triangles shipped |
|---|---|---|---|---|
| Skin (glass silhouette) | FMA7163 skin | BP10155 | 5.5 mm | ≈ 113 k |
| Arteries | FMA49894 systemic arterial tree (324 elements) | BP9300 | 1.35 mm | ≈ 163 k |
| Veins | FMA45626 systemic venous system (88 elements) | BP9321 | 1.6 mm | ≈ 49 k |
| Heart | FMA7088 heart | BP9305 | 2.2 mm | ≈ 32 k |
| Skeleton | FMA23881 skeletal system | BP9343 | 4.5 mm | ≈ 90 k |

## Changes made: the files here are a derivative work

`visual/tools/build-body.mjs` makes `body.json` and `body.bin` from the OBJ files:

- Elements are collected for each FMA concept, using `partof_element_parts.txt`.
- Axes are converted from (x, y, z) to (x, z, −y). Units are millimetres, the feet sit at y = 0 and the body faces +z.
- Each layer is **decimated** by vertex clustering on the grid shown above, then lightly Taubin-smoothed. Normals are recomputed and stored as Int8.
- Label anchors (a centre plus a principal axis) are computed for the heart, aortic arch, left and right radial arteries, left femoral artery and left common carotid artery.
- No geometry from other sources is added.
- The on-screen look is our own: glass skin, glowing vessels, and a heartbeat pulse in the shader.

To rebuild, place the unzipped OBJ folder and the two lists outside the repo, then run:

```
npm run build:body -- --src <dir>/partof_BP3D_4.0_obj_99 --lists <dir>
```

The source zip itself is **not committed**, because it is 65 MB.

| Output | SHA-256 |
|---|---|
| `body.json` | `c3b516505d2b900a658b8027d34655a046fee024f3cd3f84918546683065f085` |
| `body.bin` | `1381cb72c2beecdfec30f708dfe5a958c5f624b48271c0476554d8b15d7d640c` |

## Known limits of the source

- BodyParts3D models one adult male.
- Limb **veins** are sparse in the PART-OF tree. The arm shows the radial artery clearly and few veins.
- Vessel smoothness is limited by the 99 % reduced meshes.
