# NeuroAtlas

An educational, interactive atlas of human gross neuroanatomy. It is a selection of structures and pathways. It has not undergone independent clinical review. Individual anatomy and the effects of lesions vary. Do not use the models for diagnosis, treatment or operative planning.

## Source and reuse notices

* [Open Anatomy SPL/NAC](https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html) and the [SPL-PNL Brain Atlas](https://github.com/mhalle/spl-brain-atlas/tree/bec24db25aad5f7600e2df3becfb1f883e61ff56). Brain models, landmarks and masked MRI are modified data distributed with the [required 3D Slicer license and notice](public/models/SLICER.txt) and [acknowledgments](public/models/SPL-README.md). These represent a single individual. The lobe groups combine atlas parcels for teaching. Functional and vascular boundaries are variable.
* [Z-Anatomy](public/models/Z-ANATOMY.txt) supplies separate schematic anatomical models. The derivative systems.gz remains under CC BY-SA 4.0. Parts can be incomplete, especially small distal branches. These data are not registered to the MRI.
* [Figure index](src/figures.json) includes the original file page, title, author and individual reuse terms. Original illustrations retain their own labels and terminology. Gray’s Anatomy plates are historical references. Modern terminology and atlases may differ. CC BY [2.5](https://creativecommons.org/licenses/by/2.5/), [3.0](https://creativecommons.org/licenses/by/3.0/) and [4.0](https://creativecommons.org/licenses/by/4.0/).
* [Further reading](src/references.json) links to the educational and clinical sources. Concise study notes are original summaries, with selected direct and indirect connections, spatial relationships and possible injury patterns. These are not exhaustive.

## Geometry pipeline

The processed models are included. For reproducibility run scripts/brain.py from a directory containing the pinned SPL checkout as atlas, using Python 3.12 with NumPy, scipy, scikit-image, trimesh, fast-simplification and vtk. It uses the 1 mm NRRD coordinate grid, masks extracranial features and produces compact meshes. For the other bank obtain NervousSystem100.fbx and CardioVascular41.fbx from the pinned Z-Anatomy source and run node /path/to/scripts/export-fbx.mjs on each basename, redirecting stdout to NervousSystem100.tsv and CardioVascular41.tsv respectively. Run scripts/nerves.py in the same directory. Check the output geometry after changing the tooling.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Use `npm run build` for a production build. It checks mesh integrity, links between entries, image and citation identifiers, localized notes, MRI dimensions and pathway steps before TypeScript and Vite.

The default language is English. Polish and German provide localized summaries and an option to read the extended English text. Original image labels and citation titles are preserved. Language, theme and bookmarks use local storage. A share URL includes the current entry, language and viewer mode.

Use drag to rotate, Shift + drag to pan, wheel or pinch to zoom. Two fingers pan the touch view. Arrow keys and plus/minus work with the 3D canvas focused. Press / to search. On small screens pull the detail handle to resize the sheet. WebGL 2 and a modern browser with DecompressionStream are required for the interactive model. No user account or server-side database is needed.
