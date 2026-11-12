Utilise Higgsfield avec mes générations illimitées de l'essai (use_unlim: true) pour produire les médias ci-dessous.
Une génération à la fois (l'essai en autorise une image et une vidéo simultanées). Pour chaque recette : le modèle et les paramètres indiqués, le prompt tel quel, aucune variante.
Si une recette échoue, passe à la suivante et note-la. Quand tout est fini, réponds UNIQUEMENT avec un bloc de code qui contient une ligne par média réussi au format :
<id> <url du fichier>
puis la liste des recettes échouées.

## Pack boucles (Boucles vidéo d'ambiance)
- id: houle-vue-haut | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Drone shot looking straight down at deep blue Atlantic swell rolling slowly over a sandbar, white foam lines forming and dissolving, very slow forward drift, calm morning light. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: ecume-sable | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Low angle close shot of a thin sheet of sea foam sliding up wet sand and retreating, late afternoon golden light, shallow depth of field, static camera. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: caustiques-mur | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Sunlight reflected from a swimming pool dancing as water caustics on a white lime plaster wall, gentle slow motion, static camera, nothing else in frame. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: vapeur-the | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Steam rising slowly from a small handleless ceramic tea cup on a dark wooden table, strong backlight from a window, black background, static macro shot, slow and quiet. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: ombre-feuillage | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Soft shadows of olive tree leaves moving gently in the breeze on a warm beige plaster wall, late afternoon sun, static camera, no objects. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: perles-carrosserie | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Extreme close-up of water beads on a freshly waxed black car bonnet, a soft rectangular studio light reflection slides slowly across, macro, dark and premium, static camera. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: poussiere-atelier | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Fine foam dust floating in a single shaft of sunlight inside a dim surfboard shaping room, side lit, slow motion, static camera, no people. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: encre-eau | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Dark indigo ink slowly blooming and curling in clear water against an off-white background, macro, slow motion, static camera. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: nuages-ocean | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Timelapse of slow soft clouds drifting above a calm grey-blue ocean horizon, no sun flare, muted palette, static wide shot. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: oyats-dune | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Marram grass on a coastal dune swaying in the wind, backlit by low sun, shallow depth of field, static camera, sand grains drifting. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: voile-faseye | video | modèle: seedance_2_0 | paramètres: {"resolution":"720p","duration":8,"aspect_ratio":"16:9","generate_audio":false,"mode":"std"}
  prompt: Close shot of the edge of a white sail gently flapping in the wind against a clear pale sky, slow motion, static camera. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.

## Pack boucles-longues (Boucles longues (30 s))
- id: mer-calme-30 | video | modèle: seedance_2_5 | paramètres: {"resolution":"480p","duration":30,"aspect_ratio":"16:9","generate_audio":false,"mode":"t2v"}
  prompt: Very calm sea surface at dawn, tiny ripples, pastel grey light, slow lateral camera drift, 30 seconds, no horizon objects, no boats. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.
- id: brume-foret-30 | video | modèle: seedance_2_5 | paramètres: {"resolution":"480p","duration":30,"aspect_ratio":"16:9","generate_audio":false,"mode":"t2v"}
  prompt: Morning mist drifting slowly between pine trunks in a coastal forest, soft diffuse light, almost static camera, 30 seconds, muted green palette. Static shot or very slow camera move, real cinema camera look, no cuts, no text, no logo, no people. Made to loop as a website background: first and last frames visually close.

