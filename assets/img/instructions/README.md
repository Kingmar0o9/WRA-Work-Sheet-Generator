# Build instruction pictures

One picture for each page of the guide `build-instructions/build-a-plant-cell-instructions.pdf`,
shown by `build-instructions/index.html`. They are not drawn by hand or by AI: the script
`src/instructions/make_pages.py` renders them straight from the PDF.

- `NAME-1600.webp`, `NAME-800.webp`: what most browsers load (the small one on small screens).
- `NAME.jpg` (1000 wide): for old browsers that cannot read WebP, such as old iPads.

To change the guide, replace the PDF, run the script from the repo root, bump the pictures'
`?v=` in `build-instructions/index.html`, and update any picture description (alt text) whose
words changed.
