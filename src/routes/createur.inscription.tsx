import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LogoLink } from "@/components/app/LogoLink";
import { RouteError } from "@/components/app/RouteError";
import { toast } from "sonner";

export const Route = createFileRoute("/createur/inscription")({
  head: () => ({
    meta: [
      { title: "Inscription créateur — MoveSpot" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: CreateurInscription,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

const SPECIALTIES = [
  { value: "video", label: "Vidéaste" },
  { value: "graphisme", label: "Graphiste" },
  { value: "photo", label: "Photographe" },
  { value: "motion_design", label: "Motion designer" },
  { value: "illustration", label: "Illustrateur" },
];

const schema = z.object({
  full_name: z.string().min(2, "Nom requis"),
  email: z.string().email("Email invalide"),
  phone: z.string().optional(),
  company: z.string().optional(),
  siret: z.string().optional(),
  description: z.string().min(10, "Description trop courte (min. 10 caractères)"),
  specialties: z.array(z.string()).min(1, "Choisissez au moins une spécialité"),
  portfolio_urls: z.string().optional(),
  showreel_url: z.string().url("URL invalide").optional().or(z.literal("")),
  default_rate_cents: z.number().int().nonnegative().optional(),
  coverage_areas: z.string().optional(),
  website: z.string().url("URL invalide").optional().or(z.literal("")),
  terms_accepted: z
    .boolean()
    .refine((val) => val === true, { message: "Vous devez accepter les CGU" }),
  marketing_consent: z.boolean(),
});

type FormData = z.infer<typeof schema>;

function CreateurInscription() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { specialties: [], marketing_consent: false },
  });

  const selectedSpecialties = watch("specialties");

  function toggleSpecialty(val: string) {
    const current = selectedSpecialties ?? [];
    if (current.includes(val)) {
      setValue(
        "specialties",
        current.filter((s) => s !== val),
        { shouldValidate: true },
      );
    } else {
      setValue("specialties", [...current, val], { shouldValidate: true });
    }
  }

  async function onSubmit(data: FormData) {
    setSubmitting(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Vous devez être connecté pour vous inscrire.");
        setSubmitting(false);
        return;
      }

      const portfolioUrls = data.portfolio_urls
        ? data.portfolio_urls
            .split("\n")
            .map((u) => u.trim())
            .filter(Boolean)
        : [];

      const coverageAreas = data.coverage_areas
        ? data.coverage_areas
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean)
        : [];

      const { error } = await supabase.from("createur_profiles").insert({
        user_id: user.id,
        full_name: data.full_name,
        email: data.email,
        phone: data.phone ?? null,
        company: data.company ?? "",
        siret: data.siret ?? null,
        description: data.description,
        specialties: data.specialties,
        portfolio_urls: portfolioUrls,
        showreel_url: data.showreel_url || null,
        default_rate_cents: data.default_rate_cents ?? null,
        coverage_areas: coverageAreas,
        website: data.website || null,
        marketing_consent: data.marketing_consent,
        marketing_consent_at: data.marketing_consent ? new Date().toISOString() : null,
        terms_accepted_at: new Date().toISOString(),
        status: "pending",
      });

      if (error) throw error;

      await supabase.auth.updateUser({ data: { role: "createur" } });

      toast.success("Demande envoyée ! Vous recevrez une confirmation par email sous 48 h.");
      navigate({ to: "/createur" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur inconnue";
      toast.error(`Erreur lors de l'inscription : ${msg}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background py-10 px-4">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex justify-center mb-2">
          <LogoLink />
        </div>

        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold">Rejoignez MoveSpot en tant que créateur</h1>
          <p className="text-sm text-muted-foreground">
            Vidéastes, graphistes, photographes — créez des publicités pour nos campagnes mobiles.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Identité */}
          <fieldset className="rounded-xl border border-border p-4 space-y-3">
            <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-1">
              Identité
            </legend>

            <div>
              <label htmlFor="createur-inscription-1" className="block text-sm font-medium mb-1">
                Nom complet <span className="text-destructive">*</span>
              </label>
              <input
                id="createur-inscription-1"
                {...register("full_name")}
                placeholder="Jean Dupont"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              {errors.full_name && (
                <p className="text-xs text-destructive mt-1">{errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="createur-inscription-2" className="block text-sm font-medium mb-1">
                Email professionnel <span className="text-destructive">*</span>
              </label>
              <input
                id="createur-inscription-2"
                {...register("email")}
                type="email"
                placeholder="jean@exemple.com"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              {errors.email && (
                <p className="text-xs text-destructive mt-1">{errors.email.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="createur-inscription-3" className="block text-sm font-medium mb-1">
                  Téléphone
                </label>
                <input
                  id="createur-inscription-3"
                  {...register("phone")}
                  placeholder="+596 696 00 00 00"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div>
                <label htmlFor="createur-inscription-4" className="block text-sm font-medium mb-1">
                  Entreprise / structure
                </label>
                <input
                  id="createur-inscription-4"
                  {...register("company")}
                  placeholder="Studio Créa"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>

            <div>
              <label htmlFor="createur-inscription-5" className="block text-sm font-medium mb-1">
                SIRET <span className="text-muted-foreground font-normal">(optionnel)</span>
              </label>
              <input
                id="createur-inscription-5"
                {...register("siret")}
                placeholder="12345678901234"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </fieldset>

          {/* Spécialités */}
          <fieldset className="rounded-xl border border-border p-4 space-y-3">
            <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-1">
              Spécialités <span className="text-destructive">*</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {SPECIALTIES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => toggleSpecialty(s.value)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors ${selectedSpecialties?.includes(s.value) ? "bg-primary text-primary-foreground border-primary" : "border-border text-foreground hover:border-primary/60"}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {errors.specialties && (
              <p className="text-xs text-destructive">{errors.specialties.message}</p>
            )}
          </fieldset>

          {/* Portfolio */}
          <fieldset className="rounded-xl border border-border p-4 space-y-3">
            <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-1">
              Portfolio & tarifs
            </legend>

            <div>
              <label htmlFor="createur-inscription-6" className="block text-sm font-medium mb-1">
                Description de votre activité <span className="text-destructive">*</span>
              </label>
              <textarea
                id="createur-inscription-6"
                {...register("description")}
                rows={3}
                placeholder="Vidéaste spécialisé en publicité locale, 5 ans d'expérience en Guadeloupe..."
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
              />
              {errors.description && (
                <p className="text-xs text-destructive mt-1">{errors.description.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                URLs portfolio{" "}
                <span className="text-muted-foreground font-normal">(une par ligne)</span>
              </label>
              <textarea
                {...register("portfolio_urls")}
                rows={2}
                placeholder={"https://behance.net/monprofil\nhttps://vimeo.com/monprofil"}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
              />
            </div>

            <div>
              <label htmlFor="createur-inscription-7" className="block text-sm font-medium mb-1">
                Showreel / démo vidéo
              </label>
              <input
                id="createur-inscription-7"
                {...register("showreel_url")}
                placeholder="https://youtube.com/watch?v=..."
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              {errors.showreel_url && (
                <p className="text-xs text-destructive mt-1">{errors.showreel_url.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="createur-inscription-8" className="block text-sm font-medium mb-1">
                Site web
              </label>
              <input
                id="createur-inscription-8"
                {...register("website")}
                placeholder="https://mon-studio.com"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              {errors.website && (
                <p className="text-xs text-destructive mt-1">{errors.website.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Tarif journalier indicatif{" "}
                <span className="text-muted-foreground font-normal">(€ HT)</span>
              </label>
              <input
                type="number"
                min={0}
                step={1}
                placeholder="250"
                onChange={(e) =>
                  setValue(
                    "default_rate_cents",
                    e.target.value ? Math.round(parseFloat(e.target.value) * 100) : undefined,
                  )
                }
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Ce tarif est indicatif. MoveSpot vous contactera pour négocier mission par mission.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Zones d'intervention{" "}
                <span className="text-muted-foreground font-normal">
                  (séparées par des virgules)
                </span>
              </label>
              <input
                {...register("coverage_areas")}
                placeholder="Guadeloupe, Martinique, Paris"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </fieldset>

          {/* Consentements */}
          <fieldset className="rounded-xl border border-border p-4 space-y-3">
            <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-1">
              Consentements
            </legend>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                {...register("terms_accepted")}
                className="mt-0.5 h-4 w-4 rounded border-input text-primary"
              />
              <span className="text-sm">
                J'accepte les{" "}
                <a href="/conditions-generales" target="_blank" className="underline text-primary">
                  CGU
                </a>{" "}
                et la{" "}
                <a
                  href="/politique-confidentialite"
                  target="_blank"
                  className="underline text-primary"
                >
                  politique de confidentialité
                </a>{" "}
                de MoveSpot. <span className="text-destructive">*</span>
              </span>
            </label>
            {errors.terms_accepted && (
              <p className="text-xs text-destructive">{errors.terms_accepted.message}</p>
            )}

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                {...register("marketing_consent")}
                className="mt-0.5 h-4 w-4 rounded border-input text-primary"
              />
              <span className="text-sm text-muted-foreground">
                J'accepte de recevoir des offres et actualités MoveSpot par email (optionnel,
                révocable à tout moment).
              </span>
            </label>
          </fieldset>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-primary text-primary-foreground py-3 font-semibold text-sm disabled:opacity-50 transition-opacity"
          >
            {submitting ? "Envoi en cours…" : "Envoyer ma candidature"}
          </button>

          <p className="text-center text-xs text-muted-foreground">
            Votre profil sera examiné par l'équipe MoveSpot sous 48 h.
          </p>
        </form>
      </div>
    </div>
  );
}
