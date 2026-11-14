# Lot 2 sur 2 : 11 médias dont 2 vidéo(s)

Utilise Higgsfield avec mes générations illimitées de l'essai (use_unlim: true) pour produire les médias ci-dessous.
L'essai autorise une image et une vidéo en même temps : lance une vidéo, puis les images pendant qu'elle se calcule. Pour chaque recette : le modèle et les paramètres indiqués, le prompt tel quel, aucune variante.
Si une recette échoue, passe à la suivante et note-la. Quand tout est fini, réponds UNIQUEMENT avec un bloc de code qui contient une ligne par média réussi au format :
<id> <url du fichier>
puis la liste des recettes échouées.

- id: nuages-derive | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Soft clouds drifting slowly across a pastel sky, static camera. Dreamlike calm motion, soft light, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: rotation-ile-mousse | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: A floating mossy rock island with ferns on a plain soft white background. Single object centred, camera perfectly static, the object rotates slowly and evenly around its vertical axis through one full turn, constant speed, no cuts, no text, no logo, no people. Made to be scrubbed with page scroll: every frame must read as a clean still.
- id: rochers-flottants | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"1:1"}
  prompt: A loose cluster of small floating rocks of different sizes with patches of moss, spread out with space between them. Photorealistic, highly detailed natural materials, soft diffuse studio light. Isolated on a fully transparent background, clean soft edges, no ground, no cast shadow, no frame, no text, no logo, no watermark.
- id: montagnes-proches | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"16:9"}
  prompt: A closer mountain ridge as a darker blue silhouette along the bottom of the frame, top empty. Photorealistic, highly detailed natural materials, soft diffuse studio light. Isolated on a fully transparent background, clean soft edges, no ground, no cast shadow, no frame, no text, no logo, no watermark.
- id: escalier-nuages | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: A white stone staircase rising through soft clouds toward a bright opening of light. Dreamlike cinematic matte painting, soft atmospheric perspective, gentle volumetric light, refined muted palette with one luminous accent, very detailed, calm and poetic, no text, no logo, no watermark, no people.
- id: grotte-cristal | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: A vast cave with giant translucent crystals and a single beam of light falling from an opening above, dust in the light. Dreamlike cinematic matte painting, soft atmospheric perspective, gentle volumetric light, refined muted palette with one luminous accent, very detailed, calm and poetic, no text, no logo, no watermark, no people.
- id: ile-illustree | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: A floating island with a small house and a tree drifting above pastel clouds. Hand-painted storybook illustration, gouache and soft airbrush, visible paper grain, limited harmonious palette, calm, no text, no logo, no watermark, no people.
- id: planete-anneaux | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"1:1"}
  prompt: A small stylised planet with soft pastel rings, matte surface. Photorealistic, highly detailed natural materials, soft diffuse studio light. Isolated on a fully transparent background, clean soft edges, no ground, no cast shadow, no frame, no text, no logo, no watermark.
- id: ciel-orage | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Dramatic dark storm clouds with a break of warm light, moody, no horizon. Real photograph, wide lens, natural light, fine film grain, true colours, no birds, no aircraft, no text, no logo, no watermark.
- id: rocher-foret | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"1:1"}
  prompt: A floating rock carrying a miniature dense pine forest with low mist between the trees. Photorealistic, highly detailed natural materials, soft diffuse studio light. Isolated on a fully transparent background, clean soft edges, no ground, no cast shadow, no frame, no text, no logo, no watermark.
- id: eau-ondes | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Top-down macro of a dark pond surface with slow concentric ripples and a floating leaf. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
