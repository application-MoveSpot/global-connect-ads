import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle, Clock, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  adminListSignupLog,
  adminMarkSignupReviewed,
  type AdminSignupLogRow,
} from "@/lib/admin.functions";

export function AdminSignupLog() {
  const qc = useQueryClient();
  const listFn = useServerFn(adminListSignupLog);
  const markFn = useServerFn(adminMarkSignupReviewed);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-signup-log"],
    queryFn: () => listFn(),
  });

  const markMutation = useMutation({
    mutationFn: (vars: { id: string; reviewed: boolean }) => markFn(vars),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-signup-log"] });
      toast.success("Statut mis à jour");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows: AdminSignupLogRow[] = data?.rows ?? [];
  const flagged = rows.filter((r) => r.flagged && !r.reviewed);
  const recent = rows.slice(0, 50);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">
        Chargement…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compteurs */}
      <div className="flex flex-wrap gap-3">
        <div className="rounded-xl border border-border bg-background px-4 py-3 flex items-center gap-2">
          <Shield className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">{rows.length} comptes total</span>
        </div>
        {flagged.length > 0 && (
          <div className="rounded-xl border border-orange-300 bg-orange-50 dark:bg-orange-950/30 px-4 py-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-orange-500" />
            <span className="text-sm font-semibold text-orange-700 dark:text-orange-400">
              {flagged.length} suspect{flagged.length > 1 ? "s" : ""} à examiner
            </span>
          </div>
        )}
      </div>

      {/* Tableau */}
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left text-xs text-muted-foreground">
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3 font-medium">Raison</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((row) => (
              <tr
                key={row.id}
                className={`border-b border-border last:border-0 transition-colors ${
                  row.flagged && !row.reviewed
                    ? "bg-orange-50/50 dark:bg-orange-950/10"
                    : "hover:bg-muted/20"
                }`}
              >
                <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                  {new Date(row.created_at).toLocaleString("fr-FR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{row.email ?? "—"}</td>
                <td className="px-4 py-3">
                  {row.reviewed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 dark:bg-green-900/30 px-2 py-0.5 text-xs font-medium text-green-700 dark:text-green-400">
                      <CheckCircle className="h-3 w-3" /> Vérifié
                    </span>
                  ) : row.flagged ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 dark:bg-orange-900/30 px-2 py-0.5 text-xs font-medium text-orange-700 dark:text-orange-400">
                      <AlertTriangle className="h-3 w-3" /> Suspect
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" /> Normal
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs truncate">
                  {row.flag_reason ?? "—"}
                </td>
                <td className="px-4 py-3">
                  {row.flagged && !row.reviewed && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      disabled={markMutation.isPending}
                      onClick={() => markMutation.mutate({ id: row.id, reviewed: true })}
                    >
                      Marquer vérifié
                    </Button>
                  )}
                  {row.reviewed && (
                    <button
                      className="text-xs text-muted-foreground underline"
                      onClick={() => markMutation.mutate({ id: row.id, reviewed: false })}
                    >
                      Annuler
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Aucune inscription enregistrée
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
