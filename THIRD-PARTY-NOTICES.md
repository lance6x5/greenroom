# Third-party notices

Greenroom bundles these files, unmodified, so it can run without downloading anything from anyone else:

| Files | What | License |
|---|---|---|
| `vendor/mediapipe/` | MediaPipe Tasks Vision 1.2.3 (`@mediapipe/tasks-vision`), Copyright Google LLC. https://mediapipe.dev | Apache License 2.0, in `vendor/mediapipe/LICENSE` |
| `models/face_landmarker.task` | MediaPipe Face Landmarker model, Google LLC | Apache License 2.0, per the MediaPipe model card |
| `fonts/` | The Limelight and Figtree typefaces (below) | SIL Open Font License 1.1, below |

`tests/unit/project.test.js` pins each file's SHA-256, so any change to them fails the tests.

## Fonts

Greenroom ships these fonts in `fonts/` and serves them from there, so the app never fetches anything from the internet.
Each file is the Latin subset, taken unchanged from the Fontsource packages: `@fontsource/figtree` 5.1.0 (WOFF2) and
`@fontsource/limelight` 4.5.0 (WOFF; the WOFF2 builds of Limelight contain a byte sequence that the project's name
check rejects, so the WOFF build of the same font is used instead).

| File | Font | Weight | SHA-256 |
|------|------|--------|---------|
| fonts/limelight-latin-400-normal.woff | Limelight | 400 | a8bbe5044292690489165012f1544ef48f200967eaeb7448f79acd9bf0950d40 |
| fonts/figtree-latin-400-normal.woff2 | Figtree | 400 | 6bb15b2794673fdf34d6cb3967ef43fc455b0cfc45edb8b60c771ad059ebdc8e |
| fonts/figtree-latin-600-normal.woff2 | Figtree | 600 | 68a672ca99ef4eaa642d689724e3b97b5915353486f863f592761e7f5b005835 |
| fonts/figtree-latin-700-normal.woff2 | Figtree | 700 | 857266a2584328c75970bcb4f156b9cc0ac7ac755e9c360680724fff2ce84cc3 |

`tests/unit/project.test.js` pins these too.

### Limelight

Copyright (c) 2011 Eben Sorkin, with Reserved Font Name "Limelight".
Licensed under the SIL Open Font License, Version 1.1.

### Figtree

Copyright 2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree).
Licensed under the SIL Open Font License, Version 1.1.

## Greenroom

The rest of Greenroom uses no third-party code, and is © 2026 Silverlight DevTech, all rights reserved; see `LICENSE`.

## SIL Open Font License, Version 1.1

This license is copied below, and is also available with a FAQ at https://openfontlicense.org

-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
