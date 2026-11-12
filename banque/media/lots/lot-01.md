# Lot 1 sur 13 : 12 médias dont 3 vidéo(s)

Utilise Higgsfield avec mes générations illimitées de l'essai (use_unlim: true) pour produire les médias ci-dessous.
L'essai autorise une image et une vidéo en même temps : lance une vidéo, puis les images pendant qu'elle se calcule. Pour chaque recette : le modèle et les paramètres indiqués, le prompt tel quel, aucune variante.
Si une recette échoue, passe à la suivante et note-la. Quand tout est fini, réponds UNIQUEMENT avec un bloc de code qui contient une ligne par média réussi au format :
<id> <url du fichier>
puis la liste des recettes échouées.

- id: houle-vue-haut | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Drone shot looking straight down at deep blue Atlantic swell rolling slowly over a sandbar, white foam lines forming and dissolving, very slow forward drift, calm morning light. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: mousse-lavage | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Macro of thick white car wash foam slowly sliding down a dark glossy car door panel, soft studio light, static camera. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: houle-horizon-30 | video | modèle: seedance_2_5 | paramètres: {"resolution":"480p","duration":30,"aspect_ratio":"16:9","generate_audio":false,"mode":"t2v"}
  prompt: Wide shot of gentle ocean swell under an overcast sky, waves rolling slowly toward the camera, 30 seconds, static camera, muted blue grey. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: papier-coton | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"1:1"}
  prompt: Seamless tileable texture, top-down macro of warm off-white cotton rag paper, visible soft fibres and gentle deckled grain, perfectly flat even diffuse daylight, no shadows, no vignette, no folds, edges tile seamlessly. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: papier-kraft | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"1:1"}
  prompt: Seamless tileable texture, brown kraft paper top-down, visible fibres and slight mottling, flat even light, no creases, tiles seamlessly. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: detailing-capot | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Black sports car bonnet in a dark detailing studio, long rectangular softbox reflection perfectly mirrored on the flawless paint, foam residue drying on one side, premium and quiet, no brand. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: detailing-detail | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"16:9"}
  prompt: Close-up of a dual action polisher pad resting on a perfectly glossy dark blue car wing, reflections of studio lights, no people. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: laiton-portrait | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"9:16"}
  prompt: Vertical shot, brass ship cleat and a coiled white rope on a teak deck, soft sunset light, shallow depth of field, top third clean. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
- id: coing | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","resolution":"2k","background":"transparent","output_format":"png","aspect_ratio":"1:1"}
  prompt: A single ripe quince with one leaf, natural yellow with soft fuzz, studio product photo, isolated on a transparent background, no shadow.
- id: vagues-lignes | image | modèle: gpt_image_2_6 | paramètres: {"quality":"medium","output_format":"svg","aspect_ratio":"1:1"}
  prompt: Minimal vector pattern of parallel wavy lines suggesting ocean swell, single colour dark ink on transparent, even stroke width, no fill, flat.
- id: succes-gif | image | modèle: gpt_image_2_6 | paramètres: {"output_format":"gif","size":"288x288","frame_count":12,"frame_duration_ms":120}
  prompt: A hand-drawn checkmark drawing itself inside a circle in a loop, flat two-colour illustration, dark green on cream, simple.
- id: falaises-flysch | image | modèle: nano_banana_pro | paramètres: {"resolution":"2k","aspect_ratio":"21:9"}
  prompt: Panoramic view of layered flysch cliffs on the Basque coast at low tide, rock strata lines leading into the sea, soft evening light. Real photograph, natural light, fine film grain, true slightly desaturated colours, no advertising retouch, no text, no logo, no recognisable person.
