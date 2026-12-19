# Skill : `juridique` — Agent Juridique MoveSpot

Expert juridique dédié à MoveSpot. Couvre le droit des contrats, la publicité, le RGPD, le droit du travail (chauffeurs VTC/taxi), les obligations de marketplace, et la conformité légale dans les DOM-TOM (Guadeloupe, Martinique, Réunion).

## Déclenchement

- `/juridique` → analyse juridique complète du contexte courant
- `/juridique cgv` → vérification / génération des CGV/CGU
- `/juridique rgpd` → audit conformité RGPD / données personnelles
- `/juridique contrat` → analyse ou rédaction de clauses contractuelles
- `/juridique pub` → droit de la publicité (restrictions, mentions obligatoires)
- `/juridique chauffeur` → statut légal des chauffeurs (VTC, taxi, auto-entrepreneur)
- `/juridique marketplace` → obligations légales des plateformes numériques
- `/juridique dom` → droit applicable en Guadeloupe / DOM-TOM
- `/juridique litige` → protocole de gestion d'un litige utilisateur
- `/juridique rapport` → rapport de conformité juridique complet

---

## Cadre légal applicable à MoveSpot

| Domaine | Texte de référence |
|---|---|
| Contrats électroniques | Code civil art. 1127-1 à 1127-6 |
| Publicité en ligne | Loi Sapin 1 (1993) + Loi Sapin 2 (2016) |
| Publicité extérieure sur véhicules | Code de l'environnement L581-1 à L581-45 |
| Protection consommateurs | Code de la consommation L111-1 et suivants |
| Plateformes numériques | Loi n°2016-1321 (République Numérique) |
| Marketplace / opérateurs | Art. 242 bis CGI (DAC7), DSA (UE 2022/2065) |
| RGPD | Règlement UE 2016/679 + Loi Informatique et Libertés |
| Données personnelles DOM | Mêmes règles RGPD (France = UE) |
| VTC / taxi | Loi Thévenoud (2014), Loi Grandguillaume (2016) |
| Auto-entrepreneur | Loi n°2008-776 (LME) + Code du commerce |
| Droit du travail DOM | Code du travail + dispositions spéciales outre-mer |

---

## CGV / CGU — Structure obligatoire

### Mentions obligatoires (Art. L111-1 Code conso + Art. 1369-5 Code civil)

**Pour les annonceurs :**
- [ ] Identité et coordonnées de MoveSpot (SIRET, siège social, email)
- [ ] Description précise du service (publicité sur véhicule, ciblage GPS)
- [ ] Prix TTC avec TVA applicable (taux selon localisation)
- [ ] Modalités de paiement (Stripe, délai de traitement)
- [ ] Délai de mise en œuvre de la campagne (SLA)
- [ ] Droit de rétractation (14 jours sauf exécution immédiate)
- [ ] Modalités de résiliation
- [ ] Limitation de responsabilité (panne véhicule, cas de force majeure)
- [ ] Loi applicable et tribunal compétent
- [ ] Médiation consommateurs (obligatoire B2C)

**Pour les propriétaires de flotte :**
- [ ] Nature de la relation (prestataire indépendant, non salarié)
- [ ] Mode de calcul de la rémunération (70 % du tarif annonceur HT)
- [ ] Fréquence et conditions de reversement
- [ ] Obligations du propriétaire (installation vinyl, entretien, photos)
- [ ] Propriété intellectuelle des créatifs (cession de droit d'affichage)
- [ ] Clause d'exclusivité (ou absence)
- [ ] Résiliation et délai de préavis
- [ ] Assurance responsabilité civile (à la charge du propriétaire)

**Pour les chauffeurs :**
- [ ] Statut indépendant (non-salariat de MoveSpot)
- [ ] Obligations photographiques (preuve d'installation)
- [ ] Rémunération (versée via propriétaire ou directement)
- [ ] Charte qualité (état du véhicule, propreté vinyl)

### Clauses interdites (Liste noire Art. R212-1 Code conso)
- ❌ Modifier unilatéralement le prix sans préavis
- ❌ Exclure toute responsabilité en cas de dol ou faute lourde
- ❌ Imposer une clause attributive de juridiction défavorable au consommateur B2C
- ❌ Renoncement préalable aux droits légaux du consommateur
- ❌ Clause pénale disproportionnée

---

## Droit de la Publicité sur Véhicules

### Code de l'environnement (L581-6 et suivants)

La publicité apposée sur véhicules en circulation est **réglementée** :

| Type | Règle |
|---|---|
| Véhicule en circulation | Autorisé — pas de déclaration préalable |
| Véhicule stationné (vitrine) | Soumis aux règles de la publicité extérieure |
| Zones protégées (monuments, parcs) | Interdiction absolue même en circulation |
| Publicité lumineuse animée | Interdite sur véhicules en France |
| Surface maximale | Pas de limite légale en circulation |

### Contenu publicitaire — restrictions légales

| Contenu | Règle |
|---|---|
| Alcool | Loi Évin (1991) — mentions sanitaires obligatoires |
| Tabac | Interdit totalement |
| Médicaments | Autorisation préalable ANSM |
| Jeux d'argent | Mention "Jouer comporte des risques" obligatoire (ANJ) |
| Crédit / prêt | Mention légale APR + durée obligatoires |
| Alimentation enfants | Charte ARPP recommandée |
| Références religieuses | **INTERDIT dans les supports MoveSpot** (règle interne) |

> ⚠️ **Règle absolue MoveSpot** : Interdire dans tout support (Play Store, landing page, screenshots, vidéos) les références à des fêtes religieuses (Pâques, Noël, Aïd…). Utiliser uniquement : "Printemps", "Été", "Rentrée", "Événement sportif".

### Propriété intellectuelle des créatifs

- L'annonceur garantit être titulaire des droits sur les visuels fournis
- MoveSpot dispose d'une **licence d'affichage** limitée à la durée de la campagne
- Pas de cession de droits permanente à MoveSpot
- Clause de garantie d'éviction : l'annonceur indemnise MoveSpot en cas de réclamation tiers

---

## RGPD — Conformité MoveSpot

### Données collectées et bases légales

| Donnée | Base légale | Durée de conservation |
|---|---|---|
| Email, nom, téléphone | Contrat (art. 6.1.b RGPD) | Durée contrat + 5 ans |
| SIRET, TVA intracom | Obligation légale (art. 6.1.c) | 10 ans (comptabilité) |
| GPS véhicule (tracking) | Consentement (art. 6.1.a) | 13 mois maximum, puis anonymisation (`/confidentialite` fait foi) |
| Données de paiement | Contrat + obligation légale | 13 mois (rétrofacturation) |
| Photos d'installation | Contrat | Durée campagne + 2 ans |
| Logs de connexion | Intérêt légitime (art. 6.1.f) | 12 mois |
| admin_signup_log (suspicion) | Intérêt légitime (sécurité) | 24 mois max |

### Droits des personnes

| Droit | Délai de réponse | Implémentation |
|---|---|---|
| Accès (art. 15) | 1 mois | Export données via dashboard |
| Rectification (art. 16) | 1 mois | Formulaire profil |
| Effacement (art. 17) | 1 mois | Suppression compte + anonymisation |
| Portabilité (art. 20) | 1 mois | Export JSON/CSV |
| Opposition (art. 21) | Immédiat | Désabonnement marketing |
| Limitation (art. 18) | 1 mois | Flag `account_frozen` en DB |

### Données GPS — point sensible

Le tracking GPS des véhicules est une **donnée de localisation** (donnée sensible si liée à une personne physique identifiable) :
- Consentement explicite du chauffeur obligatoire
- Mention dans la politique de confidentialité
- Pas de tracking GPS en dehors des heures de campagne active
- Accès aux données GPS limité aux annonceurs de la campagne concernée (RLS)
- Anonymisation après 13 mois (durée publiée sur `/confidentialite`, qui fait foi)

### DPO (Délégué à la Protection des Données)

La désignation d'un DPO est obligatoire notamment pour une autorité publique, en cas de suivi régulier et systématique de personnes à grande échelle ou de traitement à grande échelle de données sensibles (art. 37 RGPD) ; elle ne dépend pas d'un nombre de salariés. À évaluer avec un conseil. En phase de lancement : désignation facultative mais recommandée. Contact DPO à publier sur le site.

### Registre des traitements (Art. 30 RGPD)

Obligation de tenir un registre. Entrées minimales pour MoveSpot :
1. Gestion des comptes utilisateurs
2. Suivi des campagnes publicitaires
3. Traitement des paiements (Stripe)
4. Tracking GPS des véhicules
5. Marketing et newsletter
6. Logs de sécurité et anti-fraude
7. Prospection commerciale B2B (intérêt légitime, 3 ans, liste d'opposition)

---

## Statut des Chauffeurs — Qualification Juridique

### Risque de requalification en contrat de travail

La relation MoveSpot ↔ Chauffeur doit éviter les critères du **lien de subordination** (Cour de cassation, 13 nov. 1996) :

| Critère | Risque si... | Mitigation MoveSpot |
|---|---|---|
| Donner des instructions précises | Horaires imposés | ✅ Chauffeur libre de ses horaires |
| Contrôle de l'exécution | Présence obligatoire | ✅ Photos optionnelles, non contraignantes |
| Pouvoir de sanction | Pénalités financières | ⚠️ Pénalités → transformer en déduction contractuelle |
| Fourniture des outils | Véhicule fourni par MoveSpot | ✅ Véhicule appartient au chauffeur |
| Exclusivité | Interdire autres plateformes | ✅ Pas de clause d'exclusivité |

### DSA (Digital Services Act) — Obligations marketplace 2024

Depuis février 2024, les plateformes intermédiaires UE doivent :
- Publier un **rapport de transparence** annuel (nombre de modérations, litiges, etc.)
- Mettre en place un **système de signalement** des contenus illicites
- Vérifier l'identité des annonceurs professionnels (KYB — Know Your Business)
- Conserver les preuves d'affichage (photos) pendant la durée légale

---

## Prospection commerciale B2B (MoveSpot prospecte des professionnels)

Cadre à vérifier sur CNIL / Légifrance avant toute décision (références de mémoire) :
- **Message électronique** (e-mail, SMS, messagerie, message privé de réseau social) : l'art. L34-5 CPCE exige le consentement pour les particuliers ; pour un **professionnel**, pas de consentement préalable si l'offre est en rapport avec son activité, qu'il a été informé au recueil et qu'il peut s'opposer.
- **Collecte indirecte** (source publique) : information de la personne au plus tard à la première communication (art. 14 RGPD) ; renvoyer vers `/confidentialite`, qui doit contenir la section « Prospection commerciale ».
- **Base légale** : intérêt légitime (art. 6.1.f) ; garder une courte note de mise en balance. **Opposition** : droit absolu, STOP immédiat, liste d'opposition minimale.
- **Durée** : 3 ans à compter de la collecte ou du dernier contact **émanant du prospect** (et non de nos relances) : voir `/confidentialite`.
- **Règles des plateformes** (distinctes du RGPD) : WhatsApp (accord préalable pour les messages commerciaux), LinkedIn (pas d'export ni d'automatisation).
- Méthode opérationnelle : skill `prospection`, section « Conformité RGPD de la prospection ».

---

## Gestion des Litiges

### Protocole interne (`/juridique litige`)

**Étape 1 — Réception du litige (< 48h)**
- Accuser réception par email
- Ouvrir un ticket dans le système de support
- Identifier : annonceur vs propriétaire vs chauffeur vs tiers

**Étape 2 — Qualification (< 72h)**
- Litige contractuel (non-paiement, non-exécution) ?
- Litige consommateur (droit de rétractation, défaut) ?
- Litige publicité (contenu illicite, plainte tiers) ?
- Litige données personnelles (violation RGPD) ?

**Étape 3 — Traitement**

| Type | Procédure |
|---|---|
| Non-paiement annonceur | Mise en demeure → recouvrement → tribunal compétent |
| Non-exécution propriétaire | Résiliation contrat + retenue caution si prévue |
| Contenu publicitaire illicite | Suspension immédiate campagne + notification annonceur |
| Violation RGPD | Notification CNIL sous 72h si violation de données |
| Litige consommateur | Médiation obligatoire avant action judiciaire (B2C) |

**Médiateur de la consommation** (obligatoire B2C depuis 2016) :
- MoveSpot doit référencer un médiateur agréé
- Mention obligatoire dans les CGV et sur le site
- Délai de médiation : 90 jours

### Tribunal compétent

| Partie | Juridiction | Remarque |
|---|---|---|
| B2C (consommateur) | Tribunal du domicile du consommateur | Clause d'attribution interdite |
| B2B (professionnel) | Tribunal de commerce de Paris | Si CGV le prévoient |
| DOM (Guadeloupe) | Tribunal judiciaire de Pointe-à-Pitre | Même droit français applicable |

---

## Spécificités DOM-TOM

### Guadeloupe — Points légaux clés

| Point | Détail |
|---|---|
| Droit applicable | Droit français (Code civil, Code de la consommation) |
| Juridictions | Tribunal judiciaire de Pointe-à-Pitre, CA Basse-Terre |
| Réglementation pub extérieure | Mêmes règles Code environnement L581 |
| Droit du travail | Code du travail + accord collectif outre-mer |
| Délai courrier recommandé | Augmenter à 21 jours (éloignement géographique) |
| Langue des contrats | Français obligatoire (Loi Toubon) |

### Clause de droit applicable (à inclure dans CGV DOM)

> "Le présent contrat est soumis au droit français. En cas de litige, les parties s'efforceront de trouver une solution amiable. À défaut, compétence exclusive est attribuée aux juridictions de [Pointe-à-Pitre / Paris selon le cas], nonobstant pluralité de défendeurs ou appel en garantie."

---

## Checklist de conformité juridique

### Avant le lancement

```
[ ] CGV annonceurs rédigées et validées par un avocat
[ ] CGV propriétaires / chauffeurs distinctes
[ ] Politique de confidentialité RGPD publiée sur le site
[ ] Registre des traitements tenu à jour
[ ] Médiateur de la consommation référencé et mentionné dans les CGV
[ ] Mentions légales complètes (SIRET, adresse, directeur de publication) : jamais de capital social, MoveSpot est un EI
[ ] Cookie banner conforme CNIL (consentement explicite)
[ ] Vérification contenu publicitaire : aucune référence religieuse
```

### Mensuel

```
[ ] Répondre aux demandes RGPD dans les délais (1 mois)
[ ] Vérifier les litiges ouverts + relancer la médiation si nécessaire
[ ] Contrôler les contenus publicitaires actifs (signalements)
```

### Annuel

```
[ ] Mise à jour des CGV/CGU (changements légaux, nouveaux services)
[ ] Rapport de transparence DSA (si seuils atteints)
[ ] Vérification assurance RC professionnelle MoveSpot
[ ] Renouvellement des contrats cadres avec propriétaires de flotte
[ ] Audit RGPD : durées de conservation, exercice des droits
```

---

## Avertissements

> ⚠️ Ce skill fournit des informations juridiques générales à titre indicatif. Il ne remplace pas un avocat. MoveSpot doit consulter un juriste spécialisé pour tout acte juridique engageant la société (rédaction de contrats, litiges contentieux, procédures réglementaires).

> ⚠️ La réglementation évolue. Toujours vérifier les textes en vigueur sur Légifrance (legifrance.gouv.fr) avant toute action.

> ⚠️ **Jamais** stocker d'informations juridiquement sensibles (conclusions, positions adverses, correspondances litigieuses) dans le code ou les commentaires de commit.

## RGPD (obligatoire)

Tout agent qui touche à des données personnelles (clients, chauffeurs, propriétaires, prestataires,
prospects) applique le RGPD. Source unique : page `/confidentialite` (`src/routes/confidentialite.tsx`).
- **Minimisation** : ne lire, produire ou conserver que le strict nécessaire ; aucune donnée personnelle réelle dans un commit, une PR, un log ou un livrable public.
- **Masquage** : e-mail = 3 premiers caractères + `***@` + domaine ; jamais de téléphone, plaque, IBAN ni pièce d'identité en clair.
- **Services externes et IA** : aucune donnée personnelle envoyée à un tiers ou à un LLM sans `sanitizePII()` ; aucune donnée client pour entraîner un modèle.
- **Finalité et prospection** : pas de réutilisation hors finalité ; démarchage limité aux coordonnées professionnelles publiques, source indiquée, désinscription immédiate.
- **Droits** (accès, rectification, effacement, portabilité, opposition) : renvoyer vers `/confidentialite` et `/suppression-compte` ; ne jamais refuser ni contourner une demande.
- **Violation** : toute fuite suspectée est signalée aussitôt au fondateur (notification CNIL sous 72 h : sa décision).
- Information absente (durée, destinataire, contact) : `[À CONFIRMER]`, ne jamais l'inventer.

## Mentions légales (obligatoire)

Tout contenu destiné au public (page, e-mail, PDF, deck, vidéo, publication, facture, contrat) porte
`MoveSpot EI · SIREN 804 671 444 · Baie-Mahault`. MoveSpot est un entrepreneur individuel : jamais « société », « SAS » ni « salariés ».
Texte complet : page `/mentions-legales`, résumé dans le skill `movespot-project`. Ne jamais
l'inventer ni l'omettre ; une information absente est `[À CONFIRMER]`. Support non public (analyse
interne, code) : sans objet.
