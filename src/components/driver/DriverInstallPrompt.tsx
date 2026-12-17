import { Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";

export function DriverInstallPrompt() {
  const { t } = useTranslation();
  const { visible, canPrompt, showIosHint, install, dismiss } = useInstallPrompt();

  if (!visible) return null;

  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
      <div className="flex items-start gap-3">
        <Smartphone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">{t("driver.install_title")}</p>
          <p className="text-xs text-muted-foreground mt-1">{t("driver.install_desc")}</p>
          {!canPrompt && showIosHint && (
            <p className="text-xs text-muted-foreground mt-2">{t("driver.install_ios_hint")}</p>
          )}
          <div className="flex gap-2 mt-3">
            {canPrompt && (
              <button
                onClick={() => void install()}
                className="rounded-lg bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold hover:bg-primary/90"
              >
                {t("driver.install_button")}
              </button>
            )}
            <button
              onClick={dismiss}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary"
            >
              {t("driver.install_dismiss")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
