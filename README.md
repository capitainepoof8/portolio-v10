# Portfolio de Soro Nontie Emmanuel

Portfolio personnel de Soro Nontie Emmanuel, étudiant en MIAGE au CESAG (Dakar). Le site a un design éditorial : grands titres, étiquettes numérotées et, sur l'accueil, un visuel WebGL animé. Il est écrit en HTML, CSS et JavaScript natifs, sans dépendance ni étape de build.

## Pages

- `index.html` : accueil avec le visuel WebGL, la présentation, les technologies et les derniers dépôts GitHub (chargés par `github-projects.js`)
- `projects.html` : sélection de projets filtrable, et section des dépôts GitHub publics en direct (chargée par `github-projects.js`)
- `about.html` : parcours et compétences
- `contact.html` : formulaire validé côté client, envoi simulé (sans backend)

Le menu est un panneau plein écran (`.site-menu`) présent dans chaque page, ouvert par le bouton « Menu ».

## Structure des fichiers

- `css/base.css` : système de design commun (variables, typographie, composants, en-tête, menu, pied de page, cartes de dépôts GitHub)
- `css/home.css`, `css/projects.css`, `css/about.css`, `css/contact.css` : styles propres à chaque page
- `script.js` : menu, transitions de page, apparitions au défilement, filtres des projets et validation du formulaire
- `js/hero-gl.js` : visuel WebGL de l'accueil, sans dépendance. Il bascule sur un repli si WebGL est indisponible et respecte la préférence de mouvement réduit
- `github-projects.js` : charge les derniers dépôts publics via l'API GitHub, met en cache le résultat une heure dans `localStorage`, et exclut les dépôts listés dans `EXCLUDED_REPOS`. Les sections ne se remplissent qu'avec un accès à Internet
- `ressources/` : images du site (portrait, logo, favicon)
- `ressources/icons/` : logos des technologies, issus de Devicon (licence MIT)
- `docs/maquettes/` : captures de maquette (non utilisées par le site)
- `.htaccess` : redirection forcée vers HTTPS sur l'hébergement Apache LWS
- `robots.txt` : règles pour les robots d'indexation et lien vers le sitemap
- `sitemap.xml` : liste des pages pour Google Search Console

## Polices

Les polices Inter Tight et JetBrains Mono sont chargées depuis Google Fonts (licence SIL Open Font License). Elles nécessitent un accès à Internet ; sans lui, des polices système prennent le relais.

## Lancement en local

Ouvrir `index.html` dans un navigateur, ou lancer un petit serveur :

```bash
python3 -m http.server 8000
```

puis ouvrir <http://localhost:8000>.

## À faire

- Brancher le formulaire de contact sur un vrai service d'envoi.
