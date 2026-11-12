# Lot 3 sur 13 : 12 médias dont 2 vidéo(s)

Utilise Higgsfield avec mes générations illimitées de l'essai (use_unlim: true) pour produire les médias ci-dessous.
L'essai autorise une image et une vidéo en même temps : lance une vidéo, puis les images pendant qu'elle se calcule. Pour chaque recette : le modèle et les paramètres indiqués, le prompt tel quel, aucune variante.
Si une recette échoue, passe à la suivante et note-la. Quand tout est fini, réponds UNIQUEMENT avec un bloc de code qui contient une ligne par média réussi au format :
<id> <url du fichier>
puis la liste des recettes échouées.

- id: caustiques-mur | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Sunlight reflected from a swimming pool dancing as water caustics on a white lime plaster wall, gentle slow motion, static camera, nothing else in frame. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: reflets-coque | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Sun reflections from rippling harbour water dancing on the white hull of a moored boat, close shot, static camera. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: beton-cire | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"1:1"}
  prompt: Seamless tileable texture, polished concrete floor seen from directly above, warm grey, subtle trowel marks and tiny air pores, soft matte sheen, flat even light, no vignette, tiles seamlessly. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: chaux | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"1:1"}
  prompt: Seamless tileable texture, hand-troweled lime plaster wall, warm off-white with subtle clouding and trowel strokes, flat even light, tiles seamlessly. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: voilier-aube | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Small classic wooden sailboat at anchor in a quiet bay at dawn, mirror-like water, pale peach and blue sky, wide shot, lots of negative space in the upper half. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: terroir-large | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Wide view of a small countryside restaurant dining room, wooden tables set with linen, stone walls, late lunch light, empty. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: detailing-portrait | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"9:16"}
  prompt: Vertical shot, glossy black car flank with a long soft light reflection, dark studio, top third clean. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: derive-surf | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"1:1"}
  prompt: A single fibreglass surfboard fin, translucent amber resin, side view, studio product photo, isolated on a transparent background, no shadow.
- id: feuille-the | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","output_format":"svg","aspect_ratio":"1:1"}
  prompt: Minimal single line drawing of a tea leaf with a bud, single colour, even stroke, flat vector, no fill.
- id: voilier-gif | image | modèle: gpt_image_2_6 | paramètres: {"output_format":"gif","size":"288x288","frame_count":12,"frame_duration_ms":120}
  prompt: A tiny sailboat bobbing on small waves in a loop, flat two-colour illustration, navy on off-white, simple.
- id: port-basque | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"21:9"}
  prompt: Panoramic small Basque fishing harbour with white and red houses, colourful boats, calm water, morning light. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: vernis-reflet | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"4:5"}
  prompt: Macro of a flawless glossy car paint surface reflecting a soft light strip, deep metallic blue. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
