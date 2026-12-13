import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { hreflangLinks } from "@/lib/seo";
import { LegalPage, LegalSection } from "@/components/app/LegalPage";

export const Route = createFileRoute("/cgv")({
  head: () => ({
    meta: [
      { title: "Conditions Générales de Vente — MoveSpot" },
      {
        name: "description",
        content:
          "Conditions Générales de Vente MoveSpot : devis cartographique, paiement par carte, portefeuille, virement bancaire B2B et reversements aux prestataires certifiés.",
      },
      { property: "og:title", content: "Conditions Générales de Vente — MoveSpot" },
      {
        property: "og:description",
        content:
          "Modalités de commande, de paiement et d'annulation des campagnes de publicité mobile MoveSpot.",
      },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: "https://move-spot.com/cgv" }, ...hreflangLinks("/cgv")],
  }),
  component: CGV,
});

function CGV() {
  const { t } = useTranslation();
  return (
    <LegalPage eyebrow={t("cgv.eyebrow")} title={t("cgv.title")} updatedAt="13 décembre 2026">
      <LegalSection title={t("cgv.s1")}>
        <p>
          Les présentes Conditions Générales de Vente (« CGV ») régissent les relations
          contractuelles entre MoveSpot et tout client (ci-après « l'Annonceur ») souhaitant
          diffuser une campagne de publicité mobile sur les véhicules référencés sur la Plateforme.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s2")}>
        <p>
          MoveSpot est une marketplace de publicité mobile : elle met en relation des annonceurs
          avec des propriétaires de véhicules, des chauffeurs et des prestataires certifiés (pose de
          covering, production vidéo, création graphique). Chaque campagne est définie par une zone
          géographique, une période de diffusion, un type de véhicule et un budget.
        </p>
        <p>
          La diffusion est mesurée par géolocalisation : distance parcourue, minutes actives et part
          du trajet réalisée dans la zone de ciblage sont restituées à l'annonceur dans son tableau
          de suivi.
        </p>
        <p>
          <strong>Fourniture et impression du support publicitaire.</strong> Le support publicitaire
          (vinyle adhésif, sticker, covering partiel ou total) est imprimé et fourni par le
          prestataire certifié MoveSpot sélectionné par l'annonceur, à partir du fichier de création
          validé par MoveSpot (BAT numérique). L'annonceur transmet son fichier graphique via la
          Plateforme ; il n'a pas à se procurer ni à livrer de support physique au prestataire ni au
          propriétaire du véhicule. Le propriétaire du véhicule n'assure en aucun cas l'impression,
          la fourniture ou le transport du support publicitaire.
        </p>
        <p>
          <strong>Option support fourni par l'annonceur.</strong> À titre exceptionnel, si
          l'annonceur dispose déjà de supports publicitaires physiques préalablement imprimés (ex. :
          vinyle prédécoupé, stickers en rouleau), il peut convenir directement avec le prestataire
          certifié que ces supports lui seront remis ou expédiés avant la date d'intervention. Dans
          ce cas, l'annonceur est seul responsable de la conformité, des dimensions et de la qualité
          d'adhérence de ses supports, et aucun remboursement ne sera accordé en cas de pose
          impossible due à un support inadapté fourni par ses soins. Le propriétaire du véhicule
          n'est en aucun cas destinataire ni dépositaire de ces supports.
        </p>
        <p>
          <strong>Impression haute définition &amp; pose professionnelle en atelier agréé.</strong>{" "}
          Pour toute campagne d'une durée <strong>égale ou supérieure à 15 jours</strong>, ou
          souscrite par abonnement mensuel, un <strong>forfait d'activation de 150 € HT</strong> est
          facturé à l'Annonceur au moment du règlement ; il couvre l'impression haute définition du
          support et la pose professionnelle en atelier agréé MoveSpot, ainsi que la gestion
          logistique et la mobilisation prioritaire du prestataire certifié. Ce forfait est{" "}
          <strong>non remboursable</strong> dès validation de la commande (voir art.&nbsp;8ter).
          Pour les campagnes courtes (inférieures à 15 jours), un{" "}
          <strong>forfait de mise en service</strong> (impression + pose en atelier) est facturé à
          l'Annonceur :
        </p>
        <ul className="list-disc pl-6 space-y-1 text-sm">
          <li>
            <strong>59 € HT</strong> — Support simple (lunette arrière ou 1 panneau latéral)
          </li>
          <li>
            <strong>79 € HT</strong> — Support double (2 portières latérales)
          </li>
          <li>
            <strong>99 € HT</strong> — Support complet / grand format (2 portières + lunette
            arrière, ou véhicule utilitaire / van)
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          Ce forfait ne s'applique pas lorsqu'un support magnétique ou micro-ventousé réutilisable
          est mis à disposition par MoveSpot, ni pour les formats disposant d'un tel kit prémonté.
        </p>
        <p>
          <strong>Dépose en fin de campagne.</strong> La dépose du support vinyle en fin de campagne
          est incluse <strong>gratuitement</strong> lors d'un passage en atelier agréé MoveSpot. Le
          vinyle utilisé est à colle enlevable (<em>removable</em>), sans trace ni altération de la
          carrosserie après dépose dans des conditions normales d'utilisation.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s3")}>
        <p>
          L'Annonceur crée un brief depuis son espace, dessine sa zone de diffusion sur la carte et
          obtient un récapitulatif de devis. La commande est validée par l'acceptation de ce devis
          puis par le règlement. Toute commande implique l'acceptation sans réserve des présentes
          CGV.
        </p>
        <p>
          Les étapes de l'itinéraire saisies par l'Annonceur sont géocodées automatiquement : la
          Plateforme calcule le tracé, les quartiers traversés, les points d'intérêt à proximité et
          une estimation d'impressions quotidiennes. Ces éléments sont fournis à titre indicatif
          pour le dimensionnement de la campagne et ne constituent pas un engagement de résultat sur
          le volume d'impressions.
        </p>
        <p>
          La validation définitive de la campagne intervient après contrôle du contenu publicitaire
          par MoveSpot, dans un délai indicatif de 24 heures ouvrées.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s4")}>
        <p>
          Le budget est calculé automatiquement à partir de la surface réelle de la zone dessinée :
          1,80 € par km² et par jour, porté à 2,70 € par km² et par jour (coefficient de densité
          1,5×) dans les grandes agglomérations. Un montant plancher de 25 € par véhicule et par
          jour s'applique.
        </p>
        <p>
          Pour les campagnes récurrentes, MoveSpot propose un abonnement mensuel par véhicule selon
          trois formules :
        </p>
        <table className="w-full text-sm border border-border rounded-lg overflow-hidden">
          <thead className="bg-secondary/50">
            <tr>
              <th className="text-left p-3 font-medium">Formule</th>
              <th className="text-left p-3 font-medium">Prix mensuel HT / véhicule</th>
              <th className="text-left p-3 font-medium">Périmètre</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr>
              <td className="p-3">Starter</td>
              <td className="p-3">29 €</td>
              <td className="p-3">Zone unique, suivi GPS et métriques de base</td>
            </tr>
            <tr>
              <td className="p-3">Standard</td>
              <td className="p-3">42 €</td>
              <td className="p-3">Multi-zones, contrôle de pose, suivi détaillé</td>
            </tr>
            <tr>
              <td className="p-3">Pro</td>
              <td className="p-3">59 €</td>
              <td className="p-3">
                Multi-zones étendues, priorité de modération, reporting avancé
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          L'abonnement est reconductible mensuellement et résiliable à tout moment depuis l'espace
          annonceur ; la résiliation prend effet à la fin de la période en cours, sans remboursement
          au prorata.
        </p>

        <p>
          <strong>Abonnement Partenaire Réseau :</strong> Les apporteurs d'affaires, agences et
          membres du programme de référencement MoveSpot bénéficient d'un abonnement mensuel{" "}
          <strong>Partenaire Réseau à 149 € HT/mois</strong>, sans engagement, résiliable à tout
          moment. Cet abonnement est distinct du rôle Propriétaire de véhicule (inscription et
          utilisation 100 % gratuites, commission de 30 % uniquement sur les campagnes encaissées)
          et des formules Prestataire poseur ci-dessus.
        </p>

        <p>
          Les prix de nos services sont indiqués en euros hors taxes (HT). La TVA applicable est
          ajoutée lors de la facturation selon les règles de territorialité en vigueur :
        </p>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Guadeloupe &amp; DOM (Martinique, Réunion)</strong> : le taux de TVA local de
            8,5 % est appliqué à la facturation.
          </li>
          <li>
            <strong>France métropolitaine</strong> : prestation exonérée de TVA (art. 259 B du CGI).
            La facture porte la mention « TVA non applicable — art. 259 B du CGI ».
          </li>
          <li>
            <strong>Union européenne (hors France)</strong> : facturation hors taxes. L'Annonceur
            professionnel est redevable de la TVA dans son pays (mécanisme de l'autoliquidation). La
            facture porte la mention « Autoliquidation — art. 196 de la Directive 2006/112/CE ».
          </li>
          <li>
            <strong>Reste du monde (hors UE)</strong> : prestation exonérée de TVA (art. 259 B du
            CGI). La facture porte la mention « Exonération de TVA — article 259 B du CGI ».
          </li>
        </ul>
      </LegalSection>

      <LegalSection title={t("cgv.s5")}>
        <p>Les modes de règlement suivants sont proposés :</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Carte bancaire (et moyens équivalents)</strong> via notre prestataire de
            paiement Stripe, en paiement unique ou par abonnement. Certaines campagnes peuvent être
            proposées avec une période d'essai gratuite de 14 jours, à l'issue de laquelle
            l'abonnement est automatiquement facturé sauf résiliation avant son terme.
          </li>
          <li>
            <strong>Portefeuille MoveSpot</strong> : l'Annonceur approvisionne un solde prépayé en
            euros et l'utilise pour régler ses campagnes. Le solde est utilisable sur la Plateforme
            et n'est pas rémunéré.
          </li>
          <li>
            <strong>Cryptomonnaie (USDC)</strong> : proposée, lorsque disponible, pour le
            rechargement du portefeuille via Stripe. La conversion est opérée par le prestataire de
            paiement ; si ce moyen n'est pas disponible pour la devise ou le pays concerné, le
            paiement par carte est proposé automatiquement.
          </li>
          <li>
            <strong>Virement bancaire</strong>, réservé aux budgets professionnels (B2B). La demande
            est instruite par MoveSpot, qui communique les coordonnées bancaires et une référence de
            paiement. Dès validation de l'encaissement par MoveSpot, la campagne rattachée est
            automatiquement marquée comme réglée, la répartition 70 / 30 est enregistrée au profit
            des bénéficiaires et l'Annonceur en est informé par email.
          </li>
        </ul>
        <p>
          Aucune diffusion n'est engagée avant réception complète du paiement ou, dans le cas d'un
          essai, avant l'enregistrement d'un moyen de paiement valide.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s6")}>
        <p>
          MoveSpot prélève une commission d'intermédiation de 30 % du montant hors taxes. Sur les 70
          % restants, MoveSpot verse directement au propriétaire du véhicule sa part de diffusion,
          et directement au poseur certifié ses honoraires de pose et de dépose, chacun via leur
          compte Stripe Connect respectif. Ces honoraires sont fixés par MoveSpot au moment de la
          planification de la mission et communiqués au poseur avant acceptation. Le chauffeur, en
          tant qu'indépendant lié au propriétaire du véhicule, est rémunéré par ce dernier selon
          l'accord bilatéral conclu entre eux ; MoveSpot n'est pas partie à cet accord. Les
          reversements sont effectués après validation des métriques de campagne et finalisation de
          la vérification d'identité et de l'IBAN des bénéficiaires.
        </p>
        <p>
          <strong>Créateurs (vidéastes et graphistes).</strong> Pour les campagnes nécessitant la
          production de contenus créatifs (motion design, vidéo, identité graphique), MoveSpot peut
          faire appel à un créateur indépendant certifié. Lorsque MoveSpot prend en charge la
          production créative pour le compte de l'Annonceur, les honoraires du créateur sont imputés
          sur la commission d'intermédiation MoveSpot (30 %) et n'affectent pas la part reversée au
          propriétaire du véhicule (70 %). La mission est communiquée au créateur avant acceptation
          ; la rémunération est versée via Stripe Connect après livraison et validation des
          livrables par MoveSpot. Lorsque l'Annonceur fournit ses propres créations, aucun honoraire
          de création n'est imputé à la campagne.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s7")}>
        <p>
          Conformément à la charte de contenu de MoveSpot, sont refusées toutes campagnes à
          caractère religieux ou de fêtes religieuses, politique ou électoral, sexistes,
          pornographiques, ou incitant à la violence, ainsi que les messages privés à caractère
          célébratoire individuel. En cas de refus, l'Annonceur en est informé par email et peut
          soumettre un nouveau contenu, sans frais supplémentaires.
        </p>
        <p>
          La pose du support sur le véhicule fait l'objet d'un contrôle sur la base de quatre
          photographies (avant, côtés, arrière) transmises via la Plateforme. La diffusion
          facturable ne démarre qu'après approbation de la pose.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s8")}>
        <p>
          L'Annonceur peut annuler sa commande sans frais jusqu'à 72 heures avant la date de
          diffusion prévue. Passé ce délai, 50 % du montant total reste dû. Aucun remboursement
          n'est possible une fois la diffusion commencée, sauf défaillance technique imputable à
          MoveSpot. En cas d'annulation avant diffusion, le montant peut, au choix de l'Annonceur,
          être recrédité sur son portefeuille MoveSpot ou remboursé selon le moyen de paiement
          d'origine.
        </p>
        <p className="text-sm text-muted-foreground">
          <strong>Disposition spéciale :</strong> en cas d'impossibilité technique de pose constatée
          par le prestataire certifié, les conditions de remboursement et d'indemnisation sont
          exclusivement régies par l'article 8bis ci-après, qui prime sur tout autre stipulation du
          présent article.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s8bis")}>
        <p>
          Lorsqu'un prestataire certifié MoveSpot (poseur) constate, sur site, une impossibilité
          technique de poser le support publicitaire sur le véhicule prévu (état de la carrosserie
          incompatible, absence du véhicule au rendez-vous, force majeure, etc.), il est tenu de
          signaler l'incident dans les 24 heures suivant la date de pose planifiée, via la
          Plateforme, avec au minimum deux photographies horodatées à l'appui.
        </p>

        <p>
          <strong>a) Remboursement — Délai de 7 jours ouvrés.</strong> Dès validation du signalement
          par MoveSpot, l'Annonceur est remboursé intégralement du montant de la campagne non
          exécutée dans un délai de <strong>7 jours ouvrés</strong>, par reversement sur le moyen de
          paiement d'origine (carte bancaire via Stripe) ou recrédit sur le portefeuille MoveSpot
          selon le choix de l'Annonceur. Ce délai correspond au traitement technique opéré par notre
          partenaire de paiement Stripe Connect.
        </p>

        <p>
          <strong>b) Véhicule alternatif — Validation expresse requise.</strong> En cas
          d'indisponibilité imprévue du véhicule initialement sélectionné, MoveSpot s'engage à
          proposer à l'Annonceur un véhicule alternatif de catégorie, de format publicitaire et de
          zone de circulation équivalents, sans surcoût. L'Annonceur dispose d'un délai de{" "}
          <strong>48 heures</strong> à compter de la notification pour{" "}
          <strong>valider expressément</strong> ce remplacement depuis son espace client ou par
          retour d'e-mail. À défaut de validation expresse dans ce délai, ou en cas de refus du
          véhicule alternatif proposé, la campagne concernée est annulée de plein droit et
          l'Annonceur bénéficie du remboursement intégral des sommes versées au prorata des jours
          non diffusés, dans les conditions du paragraphe a) ci-dessus.
        </p>

        <p>
          <strong>c) Exclusion de tout dommage et intérêt.</strong> Le remboursement intégral du
          montant de la campagne non exécutée, tel que prévu au paragraphe a) ci-dessus, constitue{" "}
          <strong>la seule et unique réparation</strong> à laquelle l'Annonceur peut prétendre au
          titre de l'impossibilité technique de pose. L'Annonceur renonce expressément à réclamer à
          MoveSpot, au prestataire ou à tout tiers intervenant dans la campagne, toute indemnité,
          dommage et intérêt, pénalité ou compensation de quelque nature que ce soit (y compris pour
          manque à gagner, préjudice d'image, perte d'une chance ou retard de campagne) consécutifs
          à ladite impossibilité technique terrain.
        </p>

        <p>
          <strong>d) Priorité sur les autres clauses.</strong> Le présent article 8bis constitue un
          régime spécial d'ordre contractuel. Il prime sur toute autre stipulation des présentes CGV
          susceptible de régler une situation d'annulation, de remboursement ou de responsabilité
          (notamment les articles 8, 10 et toute clause de force majeure), dès lors que
          l'impossibilité technique de pose a été régulièrement constatée et signalée dans les
          conditions définies ci-dessus.
        </p>
      </LegalSection>

      <LegalSection
        title={t("cgv.s8ter", {
          defaultValue: "Article 8ter — Période d'engagement et indemnité de résiliation anticipée",
        })}
      >
        <p>
          Pour les campagnes d'une durée <strong>égale ou supérieure à 15 jours</strong>, MoveSpot
          avance en début de campagne les coûts logistiques liés à la mise en œuvre (frais de pose,
          de dépose et fourniture du support vinyle, ci-après les « coûts avancés »). Ces coûts sont
          amortis progressivement au fil de la diffusion via la marge d'intermédiation MoveSpot. La
          durée d'amortissement (ci-après la « période d'engagement ») est calculée automatiquement
          par la Plateforme et communiquée à l'Annonceur avant tout paiement.
        </p>
        <p>
          <strong>a) Information pendant la période d'engagement.</strong> Depuis son tableau de
          bord, l'Annonceur visualise le nombre de jours restants avant la fin de l'amortissement et
          le montant de l'indemnité applicable en cas de résiliation immédiate. L'Annonceur doit
          valider explicitement ces conditions avant que la résiliation ne soit effective.
        </p>
        <p>
          <strong>b) Calcul de l'indemnité de résiliation anticipée.</strong> En cas de résiliation
          avant la fin de la période d'engagement, l'indemnité due à MoveSpot est calculée selon la
          formule :
        </p>
        <div className="bg-muted/50 rounded-lg p-4 my-3 font-mono text-sm text-center">
          Indemnité = max(0,&nbsp; coûts avancés&nbsp;−&nbsp;marge journalière × jours écoulés)
        </div>
        <p className="text-sm text-muted-foreground">
          La <em>marge journalière</em> correspond à 30 % du tarif journalier hors taxes payé par
          l'Annonceur. Les <em>jours écoulés</em> sont comptés à partir de la date de validation de
          la pose par MoveSpot.
        </p>
        <p>
          <strong>c) Coûts créatifs dans la formule.</strong> Lorsque MoveSpot prend en charge la
          production d'un contenu créatif pour le compte de l'Annonceur (motion design, vidéo,
          identité graphique), le coût de production validé est intégré aux coûts avancés et entre
          dans le calcul de l'indemnité selon la même formule. Cette disposition ne s'applique pas
          lorsque l'Annonceur fournit ses propres créations.
        </p>
        <p>
          <strong>d) Modalités de prélèvement.</strong> L'indemnité est prélevée automatiquement sur
          le portefeuille MoveSpot de l'Annonceur ou, à défaut, par débit du moyen de paiement
          enregistré via Stripe. Un justificatif de calcul est adressé par email dans les 24 heures
          suivant la résiliation.
        </p>
        <p>
          <strong>e) Après la période d'engagement.</strong> À l'issue de la période d'engagement,
          l'Annonceur peut résilier la campagne sans indemnité, sous réserve d'un préavis de 48
          heures.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s9")}>
        <p>
          L'Annonceur garantit qu'il détient l'ensemble des droits nécessaires sur les éléments
          fournis (images, textes, marques, vidéos) et qu'il respecte la législation applicable en
          matière de publicité. Il garantit MoveSpot contre tout recours de tiers lié à sa campagne.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s10")}>
        <p>
          MoveSpot agit en qualité d'intermédiaire et met en œuvre tous les moyens raisonnables pour
          assurer la bonne exécution des campagnes. Sa responsabilité est limitée au montant
          effectivement payé par l'Annonceur pour la campagne concernée. MoveSpot n'est pas
          responsable de l'état des véhicules, de la qualité de pose réalisée par un prestataire
          indépendant, ni des indisponibilités liées à des cas de force majeure.
        </p>
        <p className="text-sm text-muted-foreground">
          <strong>Disposition spéciale :</strong> en cas d'impossibilité technique de pose, la
          responsabilité de MoveSpot est exclusivement régie par l'article 8bis des présentes CGV,
          qui se substitue à la présente clause pour toute situation relevant de ce régime spécial.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s11")}>
        <p>
          Les données collectées dans le cadre de la commande sont traitées conformément à notre
          <a href="/confidentialite" className="text-primary hover:underline">
            {" "}
            Politique de confidentialité
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s12")}>
        <p>
          Les présentes CGV sont soumises au droit français. À défaut de résolution amiable, tout
          litige sera porté devant les tribunaux compétents du ressort du siège de MoveSpot.
        </p>
      </LegalSection>

      <LegalSection title={t("cgv.s12ter_constat")}>
        <p>
          Lorsqu'un propriétaire signale un incident sur le support vinyle publicitaire, la
          procédure de constat contradictoire décrite à l'article&nbsp;24 des Conditions Générales
          d'Utilisation s'applique. Elle produit les effets commerciaux suivants :
        </p>
        <ol className="mt-2 space-y-2 list-decimal list-inside">
          <li>
            <strong>Suspension de la campagne.</strong> La campagne est immédiatement suspendue
            (statut <em>« vérification d'incident »</em>) à compter de l'ouverture du constat. La
            durée de suspension n'est pas facturée à l'Annonceur.
          </li>
          <li>
            <strong>Repose gratuite.</strong> Si l'arbitrage MoveSpot retient un défaut
            d'installation ou de matériau, la repose du vinyle est prise en charge sans facturation
            supplémentaire. La campagne reprend à l'issue de la repose.
          </li>
          <li>
            <strong>Responsabilité du propriétaire.</strong> Si l'arbitrage retient un mauvais
            usage, un retrait volontaire anticipé du vinyle ou un dommage extérieur imputable au
            propriétaire, les frais de réimpression et de nouvelle pose par l'atelier agréé sont
            facturés au Propriétaire selon le barème forfaitaire TTC suivant :
            <ul className="list-disc list-inside mt-1.5 ml-4 space-y-0.5 text-sm">
              <li>
                <strong>Support simple</strong> (lunette arrière ou 1 panneau latéral) :{" "}
                <strong>49 € TTC</strong>
              </li>
              <li>
                <strong>Support double</strong> (2 portières latérales) : <strong>69 € TTC</strong>
              </li>
              <li>
                <strong>Support complet / grand format</strong> (2 portières + lunette arrière, ou
                véhicule utilitaire / van) : <strong>89 € TTC</strong>
              </li>
            </ul>
            <p className="mt-1.5 text-sm">
              Ce montant forfaitaire couvre l'intégralité des frais de réimpression et de nouvelle
              pose par l'atelier agréé MoveSpot. Il pourra être compensé sur les sommes en attente
              de versement au Propriétaire ou réglé par carte bancaire avant toute nouvelle
              attribution de campagne au véhicule concerné. L'Annonceur peut demander une adaptation
              tarifaire pour la durée de suspension ou un report de campagne selon les modalités en
              vigueur.
            </p>
          </li>
        </ol>
      </LegalSection>

      <LegalSection title={t("cgv.s12bis_mediation")}>
        <p>
          Conformément aux articles L.612-1, L.616-1 et R.616-1 du Code de la consommation, tout
          consommateur a le droit de recourir gratuitement à un médiateur de la consommation en vue
          de la résolution amiable du litige qui l'oppose à un professionnel. MoveSpot adhère au
          service de médiation du{" "}
          <strong>
            Centre de la Médiation de la Consommation de Conciliateurs de Justice (CM2C)
          </strong>{" "}
          — 49 Rue de Ponthieu, 75008 Paris —{" "}
          <a
            href="https://cm2c.net"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            https://cm2c.net
          </a>{" "}
          — Email :{" "}
          <a href="mailto:cm2c@cm2c.net" className="text-primary hover:underline">
            cm2c@cm2c.net
          </a>
          .
        </p>
        <p className="mt-2">
          Le consommateur peut également soumettre son litige à la plateforme européenne de
          règlement en ligne des litiges :{" "}
          <a
            href="https://ec.europa.eu/consumers/odr"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            https://ec.europa.eu/consumers/odr
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
