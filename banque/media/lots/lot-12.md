# Lot 12 sur 13 : 11 médias dont 2 vidéo(s)

Utilise Higgsfield avec mes générations illimitées de l'essai (use_unlim: true) pour produire les médias ci-dessous.
L'essai autorise une image et une vidéo en même temps : lance une vidéo, puis les images pendant qu'elle se calcule. Pour chaque recette : le modèle et les paramètres indiqués, le prompt tel quel, aucune variante.
Si une recette échoue, passe à la suivante et note-la. Quand tout est fini, réponds UNIQUEMENT avec un bloc de code qui contient une ligne par média réussi au format :
<id> <url du fichier>
puis la liste des recettes échouées.

- id: pluie-vitre | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Raindrops running down a window pane, blurred warm interior lights behind, evening, static macro shot. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: brume-foret-30 | video | modèle: seedance_2_5 | paramètres: {"resolution":"480p","duration":30,"aspect_ratio":"16:9","generate_audio":false,"mode":"t2v"}
  prompt: Morning mist drifting slowly between pine trunks in a coastal forest, soft diffuse light, almost static camera, 30 seconds, muted green palette. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: ardoise | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"1:1"}
  prompt: Seamless tileable texture, natural cleft slate surface top-down, charcoal blue-grey, subtle layered relief, flat even light, no chalk, tiles seamlessly. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: atelier-shape | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Inside a small surfboard shaping room, a raw white foam blank resting on two padded stands, low raking side light from a single wall lamp revealing the curves, planer and sanding blocks on a shelf, dust in the air, no people. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: the-jardin | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Small tea garden with neat rows of tea bushes in morning mist, gentle hills, soft green palette, no people. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: vague-portrait | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"9:16"}
  prompt: Vertical shot of a single glassy wave peeling in clear turquoise water, seen from the water level, morning sun, lots of sky at the top for text. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: theiere-fonte | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"1:1"}
  prompt: Small Japanese cast iron teapot, matte black with fine hobnail texture, three-quarter view, studio product photo, isolated on a transparent background, no shadow.
- id: rabot | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"1:1"}
  prompt: Electric surfboard planer, unbranded, side view, studio product photo, isolated on a transparent background, no text, no shadow.
- id: tasse-gif | image | modèle: gpt_image_2_6 | paramètres: {"output_format":"gif","size":"288x288","frame_count":12,"frame_duration_ms":120}
  prompt: A small tea cup with steam rising and curling in a loop, flat two-colour illustration, dark green on rice paper colour, simple.
- id: studio-olive | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Empty photography studio with a seamless paper backdrop sweep in olive green (#56651f), soft window light from the left, gentle light falloff toward the right, visible floor curve, nothing else in frame, generous empty space. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: resine-coulee | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"4:5"}
  prompt: Macro of clear resin being poured and spreading over fibreglass cloth, studio light, glossy. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
