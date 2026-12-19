import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getInvoiceData } from "@/lib/campaigns/invoice.functions";
import { useTranslation } from "react-i18next";
import { RouteError } from "@/components/app/RouteError";
import { AppHeader } from "@/components/app/AppHeader";

export const Route = createFileRoute("/advertiser/facture/$campaignId")({
  head: () => ({ meta: [{ title: "Facture — MoveSpot" }] }),
  component: FacturePage,
  errorComponent: RouteError,
});

function FacturePage() {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language;
  const { campaignId } = Route.useParams();
  const fetchInvoice = useServerFn(getInvoiceData);
  const printed = useRef(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["invoice", campaignId],
    queryFn: () => fetchInvoice({ data: { campaignId } }),
    staleTime: 10 * 60_000,
    retry: false,
  });

  // Auto-print when data arrives (once)
  useEffect(() => {
    if (data && !printed.current) {
      printed.current = true;
      setTimeout(() => window.print(), 400);
    }
  }, [data]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        {t("advertiser.facture.loading")}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-destructive p-8 text-center">
        {error instanceof Error ? error.message : t("advertiser.facture.error_not_found")}
      </div>
    );
  }

  const { campaign, profile, email } = data;
  const year = new Date(campaign.created_at).getFullYear();
  const invoiceNumber = `MS-${year}-${campaignId.slice(0, 8).toUpperCase()}`;
  const isPaid = campaign.payment_status === "paid";
  const totalHT = campaign.total_price ?? 0;

  const fmt = (d: string | null) =>
    d
      ? new Date(d).toLocaleDateString(dateLocale, {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      : "—";

  return (
    <>
      {/* Print styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
          .invoice-page { box-shadow: none !important; margin: 0 !important; padding: 24px !important; }
        }
      `}</style>

      <AppHeader
        noPrint
        right={
          <>
            <Link to="/advertiser" className="text-sm text-muted-foreground hover:text-foreground">
              {t("advertiser.facture.back")}
            </Link>
            <button
              onClick={() => window.print()}
              className="rounded-full bg-primary text-primary-foreground px-5 py-2 text-sm font-semibold hover:bg-primary/90 transition"
            >
              {t("advertiser.facture.print_btn")}
            </button>
          </>
        }
      />

      {/* Invoice */}
      <div className="min-h-screen bg-gray-100 py-10 px-4 print:bg-white print:py-0 print:px-0">
        <div
          className="invoice-page max-w-2xl mx-auto bg-white shadow-lg rounded-xl p-10 text-sm text-gray-800"
          style={{ fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}
        >
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <div className="text-2xl font-bold text-gray-900 tracking-tight">MoveSpot</div>
              <div className="text-xs text-gray-500 mt-0.5">{t("advertiser.facture.tagline")}</div>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-gray-900">
                {t("advertiser.facture.doc_type")}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">{invoiceNumber}</div>
              <div className="text-xs text-gray-500">
                {t("advertiser.facture.date_label", { date: fmt(campaign.created_at) })}
              </div>
            </div>
          </div>

          {/* Paid badge */}
          {isPaid && (
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-300 px-4 py-1.5 text-emerald-700 text-xs font-bold uppercase tracking-wide">
              {t("advertiser.facture.paid_badge")}
            </div>
          )}

          {/* From / To */}
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                {t("advertiser.facture.from_label")}
              </div>
              <div className="font-semibold text-gray-900">MoveSpot</div>
              <div className="text-gray-700 text-xs mt-0.5">
                Garry PALERME, Entrepreneur Individuel
              </div>
              <div className="text-gray-600 text-xs leading-relaxed mt-0.5">
                SIREN : 804 671 444
                <br />
                1 Lot, Immeuble Sud Jarry
                <br />
                ZAC de Houelbourg
                <br />
                97122 Baie-Mahault, Guadeloupe
                <br />
                contact@move-spot.com
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                {t("advertiser.facture.to_label")}
              </div>
              <div className="font-semibold text-gray-900">{profile.full_name}</div>
              {profile.company && <div className="text-gray-700 text-xs">{profile.company}</div>}
              {profile.siret && (
                <div className="text-gray-500 text-xs">
                  {t("advertiser.facture.siret_label")} {profile.siret}
                </div>
              )}
              {profile.address && (
                <div className="text-gray-600 text-xs leading-relaxed mt-0.5 whitespace-pre-line">
                  {profile.address}
                </div>
              )}
              <div className="text-gray-500 text-xs mt-0.5">{email}</div>
              {profile.phone && <div className="text-gray-500 text-xs">{profile.phone}</div>}
            </div>
          </div>

          {/* Line items */}
          <table className="w-full text-sm mb-6" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e5e7eb" }}>
                <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t("advertiser.facture.col_description")}
                </th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t("advertiser.facture.col_qty")}
                </th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t("advertiser.facture.col_unit")}
                </th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t("advertiser.facture.col_total")}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                <td className="py-3 pr-4">
                  <div className="font-medium text-gray-900">{campaign.spot_name}</div>
                  {campaign.spot_location && (
                    <div className="text-xs text-gray-500">{campaign.spot_location}</div>
                  )}
                  {(campaign.start_date || campaign.end_date) && (
                    <div className="text-xs text-gray-500">
                      {t("advertiser.facture.period", {
                        from: fmt(campaign.start_date),
                        to: fmt(campaign.end_date),
                      })}
                    </div>
                  )}
                  {campaign.estimated_impressions_per_day && (
                    <div className="text-xs text-gray-400">
                      {t("advertiser.facture.impressions", {
                        n: campaign.estimated_impressions_per_day.toLocaleString(dateLocale),
                      })}
                    </div>
                  )}
                </td>
                <td className="py-3 text-right text-gray-700">
                  {campaign.days_count != null
                    ? t("advertiser.facture.qty_days", { count: campaign.days_count })
                    : "—"}
                </td>
                <td className="py-3 text-right text-gray-700">
                  {campaign.spot_price != null
                    ? `${Number(campaign.spot_price).toFixed(2)} €`
                    : "—"}
                </td>
                <td className="py-3 text-right font-semibold text-gray-900">
                  {totalHT.toFixed(2)} €
                </td>
              </tr>
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end mb-6">
            <div className="w-56">
              <div className="flex justify-between py-1.5 text-gray-600">
                <span>{t("advertiser.facture.subtotal_ht")}</span>
                <span>{totalHT.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between py-1.5 text-gray-500 text-xs">
                <span>{t("advertiser.facture.vat")}</span>
                <span>{t("advertiser.facture.vat_exempt")}</span>
              </div>
              <div
                className="flex justify-between py-2 mt-1 font-bold text-gray-900 text-base"
                style={{ borderTop: "2px solid #111827" }}
              >
                <span>{t("advertiser.facture.total_ttc")}</span>
                <span>{totalHT.toFixed(2)} €</span>
              </div>
            </div>
          </div>

          {/* TVA note */}
          <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 text-xs text-gray-500 mb-4">
            {t("advertiser.facture.tva_note")}
          </div>

          {/* B2B late-payment penalty — art. L.441-10 C.com. — applies to inter-professional relations only,
              not to associations acting on a non-commercial basis (account_type !== 'association') */}
          {profile.siret && profile.account_type !== "association" && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 mb-8">
              <strong>
                Mention applicable aux seules relations inter-professionnelles (art. L. 441-10 C.
                com.)
              </strong>{" "}
              — En application de l&apos;article L. 441-10 du Code de commerce, tout retard de
              paiement entre professionnels entraîne de plein droit des pénalités de retard
              calculées au taux légal en vigueur, ainsi qu&apos;une{" "}
              <strong>indemnité forfaitaire de 40 € pour frais de recouvrement</strong> (décret n°
              2012-1115 du 2 octobre 2012). Cette clause ne s&apos;applique pas aux associations loi
              1901 agissant à titre non lucratif.
            </div>
          )}

          {/* Route zones */}
          {campaign.route_zones && campaign.route_zones.length > 0 && (
            <div className="mb-6">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                {t("advertiser.facture.zones_label")}
              </div>
              <div className="text-xs text-gray-600">{campaign.route_zones.join(", ")}</div>
            </div>
          )}

          {/* Footer */}
          <div className="border-t border-gray-200 pt-4 text-xs text-gray-400 text-center">
            MoveSpot — Garry PALERME, Entrepreneur Individuel · SIREN 804 671 444
            <br />
            1 Lot, Immeuble Sud Jarry, ZAC de Houelbourg, 97122 Baie-Mahault, Guadeloupe
            <br />
            contact@move-spot.com · TVA non applicable, art. 293 B du CGI
          </div>
        </div>
      </div>
    </>
  );
}
