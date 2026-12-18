# Déclencheur de la sonde synthétique

Worker Cloudflare qui lance le workflow GitHub `synthetic-signup.yml` toutes les 15 minutes.

**Pourquoi** : les déclencheurs planifiés de GitHub Actions sont « au mieux », retardés ou sautés
(≈ 2 exécutions en 8 h au lieu de 32). Le déclencheur planifié de Cloudflare est ponctuel. La
sonde GitHub garde son propre `schedule` en secours ; un groupe de concurrence évite tout
chevauchement.

**Contenu** : `index.ts` (point d'entrée), `wrangler.jsonc` (nom, cron, aucun accès public),
`../../src/lib/monitoring/dispatch-probe.ts` (appel à l'API GitHub, testé dans
`src/lib/monitoring/__tests__/`). Déploiement : `.github/workflows/deploy-probe-scheduler.yml`.

## Mise en route (une seule fois)

1. **Créer le jeton GitHub** : GitHub → Settings → Developer settings → Personal access tokens →
   _Fine-grained tokens_ → Generate.
   - _Repository access_ : seulement `application-MoveSpot/global-connect-ads`.
   - _Permissions → Repository → Actions_ : **Read and write**. Rien d'autre.
   - _Expiration_ : courte (90 jours max) ; noter la date de renouvellement.
2. **Déployer le Worker** : fusionner la PR (le workflow se lance) ou lancer
   _Actions → Deploy probe scheduler → Run workflow_.
3. **Enregistrer le jeton dans Cloudflare**, jamais dans le dépôt ni dans une conversation :
   Cloudflare → Workers & Pages → `movespot-probe-scheduler` → Settings → _Variables and Secrets_
   → Add → type **Secret**, nom `GITHUB_DISPATCH_TOKEN`, valeur = le jeton.
4. **Vérifier** : au quart d'heure suivant, un run « Synthetic signup probe » d'événement
   `workflow_dispatch` apparaît dans _Actions_. En cas de problème, Cloudflare → le Worker →
   _Logs_ : « Sonde non déclenchée : … » donne la raison (secret manquant, 401 jeton refusé ou
   expiré, 403/404 droits insuffisants).

## Renouvellement du jeton

Recréer un jeton (étape 1) et remplacer la valeur du secret `GITHUB_DISPATCH_TOKEN` (étape 3). Un
déploiement du Worker ne touche pas aux secrets enregistrés dans Cloudflare.

## Limite à connaître

Ce jeton permet de lancer n'importe quel workflow du dépôt qui a un déclencheur manuel, y compris
la publication npm. Le code du Worker n'appelle que `synthetic-signup.yml` ; garder une expiration
courte et révoquer le jeton au moindre doute.
