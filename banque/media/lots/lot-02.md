# Lot 2 sur 13 : 12 médias dont 3 vidéo(s)

Utilise Higgsfield avec mes générations illimitées de l'essai (use_unlim: true) pour produire les médias ci-dessous.
L'essai autorise une image et une vidéo en même temps : lance une vidéo, puis les images pendant qu'elle se calcule. Pour chaque recette : le modèle et les paramètres indiqués, le prompt tel quel, aucune variante.
Si une recette échoue, passe à la suivante et note-la. Quand tout est fini, réponds UNIQUEMENT avec un bloc de code qui contient une ligne par média réussi au format :
<id> <url du fichier>
puis la liste des recettes échouées.

- id: ecume-sable | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Low angle close shot of a thin sheet of sea foam sliding up wet sand and retreating, late afternoon golden light, shallow depth of field, static camera. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: vague-profil | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Side view of a clean glassy wave peeling slowly along a reef, turquoise water, morning light, smooth slow motion, camera on a tripod on the shore. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: flamme-bougie-30 | video | modèle: seedance_2_5 | paramètres: {"resolution":"480p","duration":30,"aspect_ratio":"16:9","generate_audio":false,"mode":"t2v"}
  prompt: A single candle flame on a dark background, almost still, tiny flickers, 30 seconds, static macro shot. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: lin-brut | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"1:1"}
  prompt: Seamless tileable texture, top-down view of natural undyed linen fabric, slub weave clearly visible, oatmeal colour, flat even diffuse light, no wrinkles, no vignette, tiles seamlessly. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: liege | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"1:1"}
  prompt: Seamless tileable texture, natural cork board top-down, fine granules, warm tan, flat even light, tiles seamlessly. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: table-terroir | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Rustic restaurant table with a stonewashed linen cloth, a ceramic plate of roasted quince with honey, a glass of white wine, crumbs of bread, late lunch sunlight, top three-quarter view. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: detailing-jantes | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Close-up of a clean alloy wheel with water beads after washing, dark background, studio light, no brand. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: atelier-portrait | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"9:16"}
  prompt: Vertical shot, surfboards standing in a rack in a sunlit workshop, warm light, top third clean for text. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: barre-laiton | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"1:1"}
  prompt: Small brass ship wheel, aged patina, front view, studio product photo, isolated on a transparent background, no shadow.
- id: rose-des-vents | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","output_format":"svg","aspect_ratio":"1:1"}
  prompt: Minimal line art compass rose, single colour, thin even strokes, nautical, flat vector, no text.
- id: vide-gif | image | modèle: gpt_image_2_6 | paramètres: {"output_format":"gif","size":"288x288","frame_count":12,"frame_duration_ms":120}
  prompt: An empty paper bag gently swaying in a loop, flat two-colour illustration, dark ink on off-white, simple.
- id: plage-aube | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"21:9"}
  prompt: Panoramic empty Atlantic beach at dawn, long gentle waves, wet sand mirror, pastel sky. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
