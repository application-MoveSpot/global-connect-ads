# MoveSpot Agents

Agents Claude Code pour [MoveSpot](https://move-spot.com) — disponibles dans toutes les sessions.

## Installation rapide

```bash
bash <(curl -s https://raw.githubusercontent.com/application-MoveSpot/movespot-agents/main/sync.sh)
```

## Agents disponibles (21)

| Agent | Commande | Rôle |
|---|---|---|
| Accueil | `/accueil` | Onboarding & orientation des nouveaux utilisateurs |
| Avocat | `/avocat` | Conseil juridique, CGV, RGPD, litiges |
| Brand Content | `/brand-content` | Identité de marque, lexique, charte éditoriale |
| Comptable | `/comptable` | Comptabilité PCG, Stripe, clôtures mensuelles |
| Cybersec | `/cybersec` | Sécurité, audit SAST, RLS Supabase |
| Fiscal | `/fiscal` | TVA, impôts, régimes fiscaux |
| Gardien | `/gardien` | Watchdog BLA, alertes sécurité |
| Growth | `/growth` | AARRR, acquisition, viral loops, A/B tests |
| Juridique | `/juridique` | Conformité légale, contrats |
| Manager | `/manager` | Orchestrateur central, planning, délégation |
| Marketing | `/marketing` | Stratégie acquisition 4 segments |
| Médiateur | `/mediateur` | Résolution litiges, escalade |
| Ops | `/ops` | Logistique terrain, poseurs, Guadeloupe |
| Physicien | `/physicien` | Modélisation impressions, CPM, ROI |
| Porte-parole | `/porte-parole` | Communiqués de presse, interviews |
| Prospection | `/prospection` | Outbound sales, ICP, séquences, CRM |
| RH | `/rh` | Ressources humaines, recrutement, contrats |
| Secrétaire | `/secretaire` | Coordination opérationnelle, emails, CR |
| SEO | `/seo` | Référencement naturel, Core Web Vitals |
| Sourcier | `/sourcier` | Traçabilité paiements, investigation |
| Support | `/support` | Tickets clients, SLAs, escalade |

## Synchronisation automatique (hook Claude Code)

Ajouter dans `~/.claude/settings.json` :

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "matcher": ".*",
        "hooks": [
          {
            "type": "command",
            "command": "[ -f /tmp/.ms-agents-synced ] || (bash /tmp/sync-ms-agents.sh && touch /tmp/.ms-agents-synced)"
          }
        ]
      }
    ]
  }
}
```
