# Chorés du mariage 💃

Le groupe propose des reels Instagram (ou TikTok, YouTube Shorts) directement depuis le menu **Partager** du téléphone, sans passer par l’App Store ni le Play Store. Sur le site, chacun vote **la danse** et **la musique** (👍 ou 👎). L’admin valide ou refuse. Quand deux personnes partagent le même reel, l’appli le détecte : une seule carte, avec « Proposé par @a et @b ».

---

## 1. Déployer sur Vercel (environ 10 min)

1. **Mettre le code sur GitHub** : crée un dépôt et pousse ce dossier (ou utilise `vercel deploy` en ligne de commande).
2. Sur **vercel.com → Add New → Project**, importe le dépôt. Framework : **Other**. Pas de build à configurer, `vercel.json` s’en occupe.
3. **Base de données** : dans le projet Vercel, va dans **Storage → Create / Marketplace → Upstash (Redis)**, offre gratuite, puis **Connect to project**. Vercel ajoute tout seul `KV_REST_API_URL` et `KV_REST_API_TOKEN`.
4. **Variables d’environnement** (Settings → Environment Variables) :
   | Variable | Exemple | Rôle |
   |---|---|---|
   | `SESSION_SECRET` | une longue chaîne aléatoire | signe les sessions |
   | `INVITE_CODE` | `mariage2027` | code à donner aux 5 ou 6 personnes |
   | `ADMIN_PSEUDOS` | `tonpseudo` | tes pseudos Insta admin, séparés par des virgules |
5. **Redeploy**. Ouvre l’URL et crée ton compte en premier.

> Sans base connectée, le site tourne en **mode démo** : un bandeau jaune s’affiche et les données s’effacent.

**Tester en local :** `npm install` puis `npm run dev`, et ouvre http://localhost:3000 (base en mémoire).

---

## 2. Installer « Chorés » dans le menu Partager

Chaque personne a ces explications **dans l’app**, via le bouton **📲 Installer**, avec son URL et son jeton déjà remplis.

### Samsung / Android
1. Ouvrir le site dans Chrome ou Samsung Internet.
2. Menu ⋮ → **Ajouter à l’écran d’accueil** → **Installer**.
3. Dans Instagram : **Partager** → **Partager via…** → **Chorés**.

Cela repose sur la *Web Share Target API* du manifeste (`public/manifest.webmanifest`).

### iPhone
Sur iPhone, un site ne peut pas apparaître dans le menu Partager : Safari ne prend pas en charge cette fonction. On passe donc par un **Raccourci**, dans l’app Raccourcis qui est préinstallée :
1. Raccourcis → **+** → nommer le raccourci **Chorés**.
2. ⓘ → activer **Afficher dans la feuille de partage**. Types acceptés : URL et Texte.
3. Action **Obtenir le contenu de l’URL** :
   - URL : `https://TON-SITE.vercel.app/api/submit`
   - Méthode **POST**, corps **JSON**
   - champ `text` = *Entrée du raccourci*
   - champ `token` = le jeton personnel affiché dans l’app
4. Action **Obtenir la valeur du dictionnaire** avec la clé `message`, puis **Afficher la notification**.

Dans Instagram : **Partager** → **Chorés**. Une notification confirme l’ajout ou signale un doublon, sans ouvrir le navigateur.

---

## 3. La musique

Instagram ne propose **pas d’API publique** qui donne la musique d’un reel. L’app essaie donc plusieurs sources, dans cet ordre :
1. **Une API tierce de ton choix**, par exemple un « Instagram scraper » sur RapidAPI (offres gratuites ou à quelques euros). Configuration :
   ```
   INSTAGRAM_API_URL=https://xxx.p.rapidapi.com/v1/post_info?code_or_id_or_url={code}
   INSTAGRAM_API_HEADERS={"x-rapidapi-key":"…","x-rapidapi-host":"xxx.p.rapidapi.com"}
   ```
   Le code cherche automatiquement `music_asset_info` et `original_sound_info`, le format renvoyé par la plupart de ces API. Si ton fournisseur renvoie un autre format, adapte `findMusic()` dans `lib/media.js`.
2. **oEmbed Meta** (`META_OEMBED_TOKEN`) pour l’auteur et la miniature.
3. Les balises publiques de la page, souvent bloquées par Instagram.
4. **En dernier recours, à la main** : champ 🎵 au moment du partage (Android et site) ou bouton « Indiquer » sur la carte.

L’app signale aussi quand **plusieurs reels différents utilisent la même musique**.

---

## 4. Doublons
- La clé d’un reel est son **code** (`instagram.com/reel/CODE`). Les paramètres de partage (`?igsh=…`) sont ignorés, et `/p/`, `/reel/` et `/reels/` donnent la même clé.
- Si le reel existe déjà, la personne est **ajoutée comme co-proposeur** et sa réponse indique « Doublon : déjà proposé par @x ».
- Si c’est la même danse dans **deux posts différents**, l’admin peut les **fusionner** (menu « Fusionner avec… »). Les proposeurs et les votes sont regroupés, et l’ancien lien reste reconnu comme doublon.

---

## 5. Structure

```
api/            fonctions serverless Vercel
  auth.js       inscription / connexion / déconnexion / moi
  submit.js     réception d’un partage (Android, Raccourci iPhone, formulaire)
  reels.js      liste + correction de la musique
  vote.js       likes danse / musique
  comments.js   commentaires (ajout, suppression par l’auteur ou l’admin)
  push.js       notifications push (abonnement, test)
  debug.js      derniers partages refusés (admin, visibles dans le profil)
  seen.js       idées déjà vues par chaque membre (badge « Nouveau »)
  thumb.js      aperçu du reel, mis en cache dans la base (les liens Instagram expirent)
  admin.js      valider / refuser / fusionner / supprimer
lib/            db (Upstash ou mémoire), auth, reconnaissance des liens, modèle
public/         interface (HTML/CSS/JS sans framework), manifest, service worker, page /share
scripts/dev-server.mjs   serveur local qui imite Vercel
```

## 6. Fonctionnement de l’appli
- **Accueil** : chaque carte montre l’aperçu du reel (touche-le pour ouvrir Instagram) et permet de **voter directement** 👍 ou 👎 pour la musique, la choré et la vibe. La liste des idées, avec les onglets À noter, Toutes, Mes idées et Retenues, et un filtre par type (Couple, Filles, Garçons, Groupe, Sans type). Chaque carte affiche le type, la musique, qui l’a proposée (badge « Proposée 2× » pour un doublon), 3 jauges Musique, Choré et Vibe, et le dernier commentaire.
- **Page d’une idée** :
  - le bouton « Regarder sur Instagram » ouvre l’app Instagram ;
  - **ton avis** : J’aime ou Pas fan, pour la musique, la choré et la vibe ;
  - **l’avis du groupe** : qui aime, qui n’aime pas, qui n’a pas encore noté ;
  - le **type de danse**, modifiable par la personne qui a proposé ou par l’admin ;
  - les **commentaires** ;
  - pour l’admin : retenir, écarter, regrouper un doublon, supprimer.
- **Nouveautés** : une idée jamais affichée à l’écran porte un badge « ✨ Nouveau » et une bannière en haut les compte. Elle devient « vue » dès qu’elle reste affichée une seconde ou qu’on l’ouvre (suivi par compte, sur tous les téléphones). Le badge reste visible pendant la visite et disparaît à la suivante.
- **Profil** (avatar en haut à droite) : statistiques, membres, guide de partage, déconnexion.

## 7. Intégrer plus tard au site du mariage
- Toutes les clés Redis sont préfixées par `choreo:`, donc la même base peut servir au site mariage sans collision.
- Il suffit de recopier `api/` et `lib/`, puis d’intégrer `public/app.js` dans une page du site, ou de garder la page telle quelle sous `/chores`.
- Si le site mariage a déjà ses comptes, remplace `currentUser()` dans `lib/auth.js` par sa propre authentification. Le reste ne change pas.

## 8. Dépannage du Raccourci iPhone
- Si la notification dit « Lien non reconnu. Reçu : « … » », le texte entre guillemets est exactement ce que le téléphone a envoyé.
- **Si c’est la légende du reel au lieu d’un lien** : ouvre le Raccourci, touche le bloc du haut « Recevoir **Texte et URL** » et ne garde que **URL**.
- **Si c’est « rien »** : vérifie que le champ `text` du corps JSON contient bien la variable **Entrée du raccourci**.
- L’admin voit les 5 derniers partages refusés en bas de son **Profil**.

## 9. TikTok et YouTube Shorts
- Liens acceptés : `tiktok.com/@compte/video/…`, liens courts `vm.tiktok.com/…` et `tiktok.com/t/…`, `youtube.com/shorts/…`, `youtu.be/…`, `youtube.com/watch?v=…`.
- Le Raccourci iPhone marche aussi depuis TikTok et YouTube : **Partager** → **Plus** (ou « Autres options ») → ton Raccourci.
- Aperçu, nom du compte et légende sont récupérés automatiquement (sans clé d’API).

## 10. Notifications push
À chaque **nouvelle vidéo**, tout le groupe reçoit une notification (sauf la personne qui l’a ajoutée). Un doublon n’envoie rien.

**Mise en place (une seule fois)**
1. Clés : `npx web-push generate-vapid-keys`. Tu peux aussi **réutiliser les clés du site mariage**.
2. Vercel → Settings → Environment Variables : `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:ton.email@…`), puis **Redeploy**.
3. Ne change plus les clés ensuite, sinon chacun devra réactiver les notifications.

**Côté membres**
- Tout le monde est abonné par défaut, sans bouton : la demande du téléphone s’ouvre toute seule au **premier toucher** dans l’appli, il suffit de toucher **Autoriser** (le téléphone l’exige une fois, aucun site ne peut s’en passer).
- **iPhone (iOS 16.4+)** : ça marche uniquement depuis l’icône de l’écran d’accueil (Safari → Partager → « Sur l’écran d’accueil »), pas dans un onglet Safari.
- Toucher la notification ouvre directement l’idée.
- Profil → Notifications : état, « Envoyer un test », « Désactiver ».

## 11. Connexion et mot de passe oublié
- La connexion dure **1 an et se prolonge à chaque visite** : personne n’a à se reconnecter, même après un déploiement (tant que `SESSION_SECRET` ne change pas).
- iPhone : l’icône de l’écran d’accueil a sa propre mémoire, il faut s’y connecter une fois.
- **Mot de passe oublié ?** sur l’écran de connexion → l’admin reçoit une notification → Profil → Le groupe → touche le nom → **Envoyer le lien…** (valable 48 h, une seule fois). La personne choisit un nouveau mot de passe et est connectée directement.

## 12. Super likes et actualisation automatique
- Chacun dispose de **3 super likes** au total (toutes idées confondues). Retirer un super like le rend réutilisable. Un super like compte 2 points dans le tri « les mieux notées ».
- L'appli se met à jour toute seule (vérification toutes les 5 s quand elle est ouverte) : votes, commentaires, super likes et nouvelles idées apparaissent sans tirer vers le bas. La vérification est légère : le serveur ne renvoie la liste que si quelque chose a changé (compteur `choreo:rev`).
