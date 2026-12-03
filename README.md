# Le pingouin prend la page ! — Kernel Panic Systems

Un mini-jeu à glisser dans n'importe quelle page web. Un pingouin de garde, éjecté d'un serveur en *kernel panic*, atterrit dans votre page et doit récupérer des poissons-correctifs pour relancer le système. Les vrais éléments de la page forment le décor :

| Élément | Rôle |
|---|---|
| Titres, images, tableaux, `pre`, `hr`, `blockquote` | Plateforme (↓ pour descendre au travers) |
| `p` | Glace fine : elle casse si on reste dessus |
| `ul` / `ol` | Échelle |
| `button`, `a.btn`, `[role=button]` | Mur (ou trappe, s'il barre toute la largeur) |
| Champs de `form` | Trampoline (↓ maintenu pour passer au travers) |
| `span` | Boules de neige à ramasser |
| `div` encadré ou coloré | Nid de bugs |
| `data-penguin="goal"`, sinon le bouton le plus bas | Objectif, verrouillé tant qu'il manque des correctifs |

Trois sortes de correctifs : pris dans la glace (tirer dessus), verrouillé en haut d'une échelle (interrupteur tout en bas), ou suspendu (sauter).

## Installation

```html
<script src="penguin.js"></script>   <!-- juste avant </body> -->
```

Un bouton « 🐧 Lancer le pingouin » apparaît en bas à droite. Le jeu ne modifie pas la page : tout est retiré à la sortie (Échap ou ✕).

Options sur la balise `<script>` :
- `data-patches="5"` : nombre de correctifs à trouver (1 à 8, 3 par défaut)
- `data-autostart` : lance le jeu au chargement
- `data-no-launcher` : pas de bouton, lancement par `PenguinTakeover.start()`

Forcer un rôle : `data-penguin="platform|ice|ladder|wall|spring|ammo|den|goal|ignore"` sur n'importe quel élément.

## Commandes

← → (ou Q/D, A/D) bouger · Espace sauter, maintenu : planer · X tirer une boule de neige · ↑ ↓ grimper · ↓ descendre au travers · R remonter en haut · Échap quitter. Sur mobile, des boutons tactiles s'affichent.

## Démo

Ouvrez `index.html` via un petit serveur local, par exemple :

```
python -m http.server 8765 --bind 127.0.0.1 --directory pingouin-prend-la-page
```
puis http://localhost:8765.
