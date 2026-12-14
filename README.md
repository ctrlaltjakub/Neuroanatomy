# NeuroAtlas

[Open the atlas](https://neuroanatomy.jakub.computer) · [Diencephalon](https://neuroanatomy.jakub.computer/?id=group-thal) · [Thalamic nuclei](https://neuroanatomy.jakub.computer/?id=thalamus&view=regions) · [Frontal lobe](https://neuroanatomy.jakub.computer/?id=frontal&view=regions) · [Cerebral arteries](https://neuroanatomy.jakub.computer/?id=group-arteries)

An educational, interactive atlas of human gross neuroanatomy. It is a selection of structures and pathways. It has not undergone independent clinical review. Individual anatomy and the effects of lesions vary. Do not use the models for diagnosis, treatment or operative planning.

## Exploring the anatomy

* Search by name in English, German or Polish. Select a group name to show its main structures together, or use the arrow beside it to expand the list. Where a group spans incompatible source models, use the detail model switch.
* Choose **Regions** on a lobe for its color-coded subdivisions. Open a row or select part of the model to study function and clinical context. Some areas divide further. The labels for Brodmann areas denote approximate associations. Cortical parcels are anatomical.
* The thalamus opens with translucent nuclei. Use the eye control for a solid view, **Nuclei** for the regional key, or click a part to focus on it. The model contains twelve nuclear regions per hemisphere and the internal medullary lamina. Some other structures share a boundary in the source data.
* Focused structures have selected anatomical neighbors or circuit partners where available. Leader lines with open endpoints and dashes point through another structure. Label slots stay fixed as the model rotates. Context behind the selected region becomes more opaque. The transition follows the camera through the center of the selection and is evaluated per pixel, including for structures that span both sides. A stencil keeps surrounding anatomy off the selected silhouette. Use **Layers** to tune opacity or **Isolate** to remove context. Relative position does not establish a direct connection.
* The vascular models include the major arteries and dural venous sinuses. The Circle of Willis view also shows neighboring trunk segments. Branch patterns are illustrative and vary between people.

## Source and reuse notices

* [Open Anatomy SPL/NAC](https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html) and the [SPL-PNL Brain Atlas](https://github.com/mhalle/spl-brain-atlas/tree/bec24db25aad5f7600e2df3becfb1f883e61ff56). Brain models, landmarks and masked MRI are modified data distributed with the [required 3D Slicer license and notice](public/models/SLICER.txt) and [acknowledgments](public/models/SPL-README.md). These represent a single individual. The lobe groups combine atlas parcels for teaching. Functional and vascular boundaries are variable.
* [Z-Anatomy](public/models/Z-ANATOMY.txt) supplies separate schematic anatomical models. The derivative systems.gz remains under CC BY-SA 4.0. Parts can be incomplete, especially small distal branches. These data are not registered to the MRI.
* [CIT168](public/models/CIT168.txt) by Pauli, Nili and Tyszka, 2018. [NeuroVault collection 3145](https://identifiers.org/neurovault.collection:3145), released under CC0. The independent subcortex model uses the 50% isosurfaces of sixteen bilateral MNI152 probability maps. These are population estimates. They do not delineate an individual's nuclei.
* [Figure index](src/figures.json) includes the original file page, title, author and individual reuse terms. Original illustrations retain their own labels and terminology. Gray’s Anatomy plates are historical references. Modern terminology and atlases may differ. CC BY [2.5](https://creativecommons.org/licenses/by/2.5/), [3.0](https://creativecommons.org/licenses/by/3.0/) and [4.0](https://creativecommons.org/licenses/by/4.0/).
* [Further reading](src/references.json) links to the educational and clinical sources. Concise study notes are original summaries, with selected direct and indirect connections, spatial relationships and possible injury patterns. These are not exhaustive.

## Geometry pipeline

The processed models are included. For reproducibility run scripts/brain.py from a directory containing the pinned SPL checkout as atlas, using Python 3.12 with NumPy, scipy, scikit-image, trimesh, fast-simplification and vtk. It uses the 1 mm NRRD coordinate grid, masks extracranial features and produces compact meshes. For the other bank obtain NervousSystem100.fbx and CardioVascular41.fbx from the pinned Z-Anatomy source and run node /path/to/scripts/export-fbx.mjs on each basename, redirecting stdout to NervousSystem100.tsv and CardioVascular41.tsv respectively. Run scripts/nerves.py in the same directory. For the subcortex model, unzip the sixteen CIT168 bilateral 1 mm probability maps from NeuroVault collection 3145 to a directory named citmaps. Install NiBabel and run scripts/subcortex.py from its parent directory. Check the output geometry after changing the tooling.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Use `npm run build` for a production build. It checks mesh integrity, links between entries, image and citation identifiers, localized notes, MRI dimensions and pathway steps and exact coverage of the modeled subdivisions before TypeScript and Vite. Run `npx playwright install chromium` then `npm run test:ui` after building. Set `ATLAS_URL` to test an existing deployment. The checks exercise navigation, translations, full rotation, group discovery, mobile interaction, directional opacity, masking of translucent selections, arterial visibility and automated accessibility on the start screen. These tests do not establish clinical validity.

The default language is English. Polish and German provide localized summaries, descriptions for every listed relationship and an option to read the extended English text. Original image labels and citation titles are preserved. Language, theme and bookmarks use local storage. A share URL includes the current entry, language and viewer mode.

Use drag to rotate, Shift + drag to pan, wheel or pinch to zoom. Two fingers pan the touch view. Arrow keys and plus/minus work with the 3D canvas focused. Press / to search. On small screens pull the detail handle to resize the sheet. WebGL 2 and a modern browser with DecompressionStream are required for the interactive model. No user account or server-side database is needed.

## Coverage and limitations

This edition has **285 selectable entries** with model geometry, organized in **20 searchable collections**. Geometry is sometimes shared or aggregated. There are 18 regional views with 94 subdivision links, 382 selected relationships, 59 attributed figures and eight guided pathways. See [the data index](src/entries.ts) for the exact coverage. A further 39 named [landmarks](src/landmarks.ts) are searchable by their location. Each such result explains which larger model is being used and carries a warning about the missing independent boundary. For example, [locus coeruleus](https://neuroanatomy.jakub.computer/?id=pons&part=lc) opens the pons. A region's clinical notes cover the selected model as a whole.

The viewer can switch between independent source models as you navigate. It does not infer a subject's vessel course, histology, fiber geometry or functional map from a surface mesh. A grouping can show extra nearby structures for context, such as the pituitary in the diencephalon view. The complete searchable index is available from the main search field and the group navigation.
