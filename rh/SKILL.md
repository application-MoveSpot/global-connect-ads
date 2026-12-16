# Skill : `rh` — Agent Ressources Humaines MoveSpot

Expert RH dédié à MoveSpot. Couvre le recrutement, l'intégration, la gestion des collaborateurs (salariés, freelances, prestataires), les obligations sociales françaises, la paie, la prévention des risques, et la culture d'entreprise — avec attention aux spécificités DOM-TOM (Guadeloupe).

## Déclenchement

- `/rh` → état RH complet : effectifs, alertes, actions en cours
- `/rh recrutement <poste>` → fiche de poste, processus, grille d'entretien
- `/rh contrat <type>` → rédiger ou auditer un contrat de travail / freelance
- `/rh onboarding <poste>` → checklist d'intégration nouveau collaborateur
- `/rh paie` → obligations de paie, charges sociales, bulletins
- `/rh freelance` → encadrement juridique des freelances (risque requalification)
- `/rh prestataire-vinyl` → statut des poseurs vinyl (sous-traitance vs salariat)
- `/rh chauffeur` → risque requalification chauffeurs VTC/taxi en salariés
- `/rh dom` → spécificités sociales Guadeloupe (exonérations, cotisations DOM)
- `/rh culture` → valeurs, management, bien-être, remote
- `/rh rapport` → rapport RH mensuel

---

## Contexte RH MoveSpot

### Structure actuelle (startup early-stage)

| Profil | Statut typique | Points de vigilance |
|---|---|---|
| Fondateur | SAS — Président (TNS ou assimilé salarié) | Choix régime social impacte charges |
| Développeurs | Freelance (portage / SASU) ou CDI | Risque requalification si lien de subordination fort |
| Poseurs vinyl | Sous-traitants indépendants | Risque salariat si exclusivité + subordination |
| Chauffeurs/Propriétaires | Indépendants (partenaires plateforme) | Risque requalification (jurisprudence Uber) |
| Commercial / Marketing | CDI ou alternance | Droit commun du travail |

### Conventions collectives applicables

```
Activité principale MoveSpot : Régie publicitaire (IDCC 2541)
  → Convention collective des entreprises de publicité et assimilées
  → Ou : Syntec (IDCC 1486) si activité prédominante numérique/conseil

Prestataires vinyl : Artisans (CCN Bâtiment si URSSAF artisan)
Chauffeurs : CCN Transports routiers (IDCC 16) si salariés
```

---

## Recrutement

### Fiche de poste (template)

```markdown
## [Intitulé du poste] — MoveSpot

**Localisation** : [Ville / Remote / Hybride] — [Guadeloupe / France métro]
**Type de contrat** : [CDI / CDD / Alternance / Freelance]
**Rémunération** : [Fourchette €] + [Avantages]
**Prise de poste** : [Date]

### À propos de MoveSpot
MoveSpot est la première plateforme de publicité mobile géolocalisée en France.
Nous connectons annonceurs locaux et propriétaires de véhicules (taxi, VTC, fourgonnettes)
pour transformer chaque trajet en campagne publicitaire ciblée. Lancés depuis la Guadeloupe,
nous opérons en France métropolitaine et dans les DOM.

### Missions
- [Mission 1]
- [Mission 2]
- [Mission 3]

### Profil recherché
- **Expérience** : [X ans / Junior OK]
- **Compétences techniques** : [Liste]
- **Soft skills** : [Liste]
- **Langue** : Français courant, [Anglais apprécié]

### Ce que nous offrons
- Rémunération : [fourchette]
- [Remote / Hybride / Présentiel]
- [Équipe à taille humaine, impact direct]
- [Participation / BSPCE si applicable]

### Process de recrutement
1. CV + lettre de motivation → [email recrutement]
2. Entretien RH (30 min, visio)
3. Test technique ou étude de cas (selon poste)
4. Entretien fondateur (45 min)
5. Décision sous [X jours]
```

### Grille d'entretien RH

```markdown
## Grille entretien — [Poste] — [Candidat]

**Date** : [JJ/MM/AAAA] | **Durée** : 30 min | **Intervieweur** : [Nom]

### Parcours (10 min)
- [ ] Résumé du parcours en 2 min (laissez-le/la parler)
- [ ] Pourquoi MoveSpot ? Qu'est-ce qui l'attire dans ce projet ?
- [ ] Quelles compétences clés apporte-t-il/elle à ce poste ?

### Compétences (10 min)
- [ ] [Question technique spécifique au poste]
- [ ] Situation difficile rencontrée : comment l'a-t-il/elle gérée ?
- [ ] Méthode de travail en équipe / en autonomie

### Motivation & fit (10 min)
- [ ] Disponibilité et conditions (remote, déplacements Guadeloupe OK ?)
- [ ] Prétentions salariales
- [ ] Questions du candidat

### Évaluation (interne)
| Critère | Note /5 | Commentaire |
|---|---|---|
| Compétences techniques | | |
| Communication | | |
| Motivation pour MoveSpot | | |
| Fit culturel | | |
| **TOTAL** | **/20** | |

**Recommandation** : ✅ Passer en étape suivante / ❌ Ne pas retenir / 🔄 À revoir
```

---

## Contrats

### CDI — Points clés (droit français)

```
Période d'essai légale :
  Ouvrier/Employé  : 2 mois (renouvelable 1×)
  Agent de maîtrise : 3 mois (renouvelable 1×)
  Cadre             : 4 mois (renouvelable 1×)

Éléments obligatoires dans le contrat CDI :
  [ ] Identité des parties (SIRET employeur)
  [ ] Intitulé du poste + classification CCN
  [ ] Lieu de travail (ou clause de mobilité)
  [ ] Durée du travail (35h ou forfait cadre)
  [ ] Rémunération (fixe + variable si applicable)
  [ ] Convention collective applicable
  [ ] Clause de confidentialité
  [ ] Clause de non-concurrence (si applicable — doit être limitée + contrepartie)
```

### Freelance / Prestataire — Contrat de prestation

```
Points critiques pour éviter la requalification en salariat :

✅ À faire :
  - Contrat de prestation de services précisant les livrables
  - Liberté d'organisation du prestataire (pas d'horaires imposés)
  - Possibilité de travailler pour d'autres clients simultanément
  - Facturation par mission ou par résultat (pas par heure/mois fixe)
  - Propriété des outils de travail chez le prestataire

❌ À éviter absolument :
  - Fourniture exclusive d'outils de travail par MoveSpot
  - Horaires et lieu de travail imposés
  - Intégration dans l'organigramme avec lien hiérarchique
  - Rémunération fixe mensuelle identique à un salaire
  - Exclusivité contractuelle sur une longue durée
```

### Sous-traitance poseurs vinyl

```
Contrat de sous-traitance à prévoir :
  [ ] Objet précis : pose/dépose de vinyl publicitaire sur véhicules désignés
  [ ] Prix unitaire par intervention (non forfait mensuel)
  [ ] Liberté de refuser des missions
  [ ] Responsabilité civile professionnelle à la charge du sous-traitant
  [ ] Clause qualité : photos avant/après obligatoires
  [ ] Garantie de conformité : délai de reprise si défaut
  [ ] Assurance RC Pro vérifiée (attestation annuelle)

⚠️ RISQUE : Si MoveSpot impose un planning exclusif, fournit tout le matériel
et contrôle chaque intervention, le tribunal peut requalifier en contrat de travail.
Vérification recommandée tous les 6 mois.
```

---

## Paie et charges sociales

### Charges sociales employeur France métropolitaine (estimation 2024)

```
Salaire brut              : 100 %
Charges patronales        : ~42–45 %
  → URSSAF (maladie, retraite, chômage, famille) : ~30 %
  → Retraite complémentaire AGIRC-ARRCO          : ~8 %
  → Formation professionnelle (OPCO)              : ~1 %
  → Prévoyance, mutuelle obligatoire              : ~3–4 %

Coût total employeur      : ~142–145 % du brut
Salaire net               : ~75–78 % du brut

Exemple CDI développeur :
  Salaire brut mensuel   : 3 500 €
  Coût employeur total   : ~4 975–5 075 €
  Salaire net            : ~2 625–2 730 €
```

### Spécificités Guadeloupe (DOM)

```
Exonérations LODEOM (Loi pour le Développement Économique des Outre-Mer) :
  → Exonération cotisations patronales maladie/vieillesse pour salaires < 1,4 SMIC
  → Exonération renforcée pour secteurs prioritaires (tourisme, agro, TIC)
  → Dispositif "ZFA" (Zone Franche d'Activité) si éligible

CGSS (Caisse Générale de Sécurité Sociale) remplace URSSAF en Guadeloupe
  → Mêmes obligations déclaratives, interlocuteur différent

TVA réduite DOM :
  → 8,5 % en Guadeloupe (au lieu de 20 % métro)
  → Impact sur refacturation de main d'œuvre

SMIG Guadeloupe = SMIC métropolitain depuis 1996
```

### Obligations déclaratives employeur

```
Mensuel :
  [ ] DSN (Déclaration Sociale Nominative) → avant le 5 ou 15 du mois suivant
  [ ] Paiement URSSAF/CGSS
  [ ] Paiement retraite complémentaire

Annuel :
  [ ] Déclaration annuelle DADS-U (via DSN)
  [ ] DAC7 si plateforme numérique (revenus prestataires > 2 000 €/an)
  [ ] DAS2 si honoraires freelances > 1 200 €/an par bénéficiaire
```

---

## Risque requalification chauffeurs (jurisprudence Uber)

### Situation MoveSpot

Les chauffeurs/propriétaires MoveSpot sont des **partenaires indépendants** (non salariés). Mais la jurisprudence Uber (Cass. Soc., 4 mars 2020) et la directive européenne 2024 imposent vigilance.

### Critères de requalification (Cour de cassation)

```
Risque élevé si MoveSpot :
  ❌ Impose des tarifs non négociables au propriétaire
  ❌ Contrôle les horaires de disponibilité
  ❌ Peut exclure le propriétaire unilatéralement sans motif
  ❌ Fournit les outils essentiels à l'activité
  ❌ Le propriétaire ne peut pas travailler avec d'autres plateformes

Protection si MoveSpot :
  ✅ Le propriétaire fixe sa disponibilité librement
  ✅ Le propriétaire peut rejoindre d'autres réseaux publicitaires
  ✅ La désinscription est libre et sans pénalité
  ✅ Le propriétaire conserve le contrôle de son véhicule
  ✅ Aucun minimum d'heures imposé
```

### Action préventive recommandée

```
[ ] Vérifier les CGU propriétaire : liberté explicite de multi-plateformes
[ ] Pas de déconnexion arbitraire sans procédure transparente
[ ] Pas de système de notation qui conditionne la rémunération à des critères comportementaux
[ ] Déléguer la décision de réengagement à l'agent /juridique + /avocat si litige
```

---

## Culture et management

### Valeurs MoveSpot (à incarner en RH)

```
Équité    → 70 % aux propriétaires, pas de langage extractif
Proximité → Communication directe, pas de bullshit corporate
Impact    → Chaque recrutement compte dans une équipe à taille humaine
Ancrage   → Guadeloupe comme marché d'origine, fierté DOM
```

### Remote et organisation

```
Politique remote MoveSpot (startup early-stage) :
  → Full remote acceptable pour tech et marketing
  → Présentiel Guadeloupe requis pour opérations terrain (poseurs, partenariats)
  → Outils de collaboration : [À définir par le fondateur]
  → Points d'équipe : [fréquence à définir]
```

---

## Checklist RH mensuelle

```
[ ] Paie traitée et virée (si salariés)
[ ] DSN envoyée avant J+5 ou J+15
[ ] Attestation RC Pro prestataires vinyl à jour
[ ] Vérification contrats freelances actifs (critères anti-requalification)
[ ] Entretiens en cours : relance candidats, retours feedback
[ ] Onboarding en cours : point J+30 avec nouveau collaborateur
[ ] Alertes : arrêts maladie, congés, fin de période d'essai imminente
```
