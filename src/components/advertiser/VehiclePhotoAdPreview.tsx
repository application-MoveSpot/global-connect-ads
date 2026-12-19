import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { useVehiclePhotoUrls } from "@/hooks/useVehiclePhotoUrls";
import { useProcessedLogo } from "@/hooks/useProcessedLogo";
import { parseCoveringZone, zoneForPhoto, type CoveringZone } from "@/lib/fleet/covering-geometry";
import { CoveringOverlay } from "./CoveringOverlay";

type Props = {
  vehicleId: string;
  brandColor: string;
  logoUrl: string | null;
  videoFile?: File | null;
};

export function VehiclePhotoAdPreview({ vehicleId, brandColor, logoUrl, videoFile }: Props) {
  const { t } = useTranslation();
  const [rawPhotos, setRawPhotos] = useState<string[] | null>(null);
  const [coveringZone, setCoveringZone] = useState<CoveringZone | null>(null);
  const [index, setIndex] = useState(0);
  const photos = useVehiclePhotoUrls(rawPhotos);
  const [videoObjectUrl, setVideoObjectUrl] = useState<string | null>(null);
  const {
    processedUrl: processedLogoUrl,
    isProcessing: isProcessingLogo,
    isDetoured: isLogoDetoured,
    error: logoError,
  } = useProcessedLogo(logoUrl);

  useEffect(() => {
    if (!videoFile) {
      setVideoObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(videoFile);
    setVideoObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  useEffect(() => {
    setIndex(0);
    setRawPhotos(null);
    setCoveringZone(null);
    let cancelled = false;
    supabase
      .from("vehicles")
      .select("photos, covering_zone")
      .eq("id", vehicleId)
      .single()
      .then(({ data }) => {
        if (cancelled) return;
        setRawPhotos(data?.photos ?? []);
        setCoveringZone(parseCoveringZone(data?.covering_zone));
      });
    return () => {
      cancelled = true;
    };
  }, [vehicleId]);

  if (rawPhotos === null) {
    return (
      <div className="h-56 rounded-xl bg-secondary/40 flex items-center justify-center animate-pulse">
        <span className="text-sm text-muted-foreground">{t("vehicle_photo_preview.loading")}</span>
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <div className="h-56 rounded-xl bg-secondary/40 border border-dashed border-border flex flex-col items-center justify-center gap-2">
        <span className="text-2xl">📷</span>
        <p className="text-sm text-muted-foreground">{t("vehicle_photo_preview.no_photos")}</p>
        <p className="text-xs text-muted-foreground/60">
          {t("vehicle_photo_preview.no_photos_hint")}
        </p>
      </div>
    );
  }

  const prev = () => setIndex((i) => (i - 1 + photos.length) % photos.length);
  const next = () => setIndex((i) => (i + 1) % photos.length);

  return (
    <div className="space-y-2">
      <div className="covering-frame rounded-xl overflow-hidden bg-background">
        <img
          src={photos[index]}
          alt={t("ad_spots.vehicle_fallback")}
          draggable={false}
          className="covering-photo"
        />

        {videoObjectUrl ? (
          /* Video creative overlay for LED/screen vehicles */
          <video
            src={videoObjectUrl}
            autoPlay
            muted
            loop
            playsInline
            style={{
              position: "absolute",
              inset: "10% 6%",
              width: "88%",
              height: "80%",
              objectFit: "contain",
              borderRadius: 6,
              pointerEvents: "none",
            }}
          />
        ) : zoneForPhoto(coveringZone, index, rawPhotos[index]) ? (
          <CoveringOverlay
            brandColor={brandColor}
            processedLogoUrl={processedLogoUrl}
            isProcessingLogo={isProcessingLogo}
            isLogoDetoured={isLogoDetoured}
            zone={zoneForPhoto(coveringZone, index, rawPhotos[index])}
            photoUrl={photos[index] ?? ""}
          />
        ) : null}

        {/* Navigation */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label={t("vehicle_photo_preview.aria_prev")}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/80 hover:bg-background transition flex items-center justify-center text-lg"
              style={{ zIndex: 2 }}
            >
              ‹
            </button>
            <button
              type="button"
              onClick={next}
              aria-label={t("vehicle_photo_preview.aria_next")}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/80 hover:bg-background transition flex items-center justify-center text-lg"
              style={{ zIndex: 2 }}
            >
              ›
            </button>
            <div
              className="absolute bottom-2 right-2 text-xs bg-background/70 text-foreground rounded-full px-2 py-0.5"
              style={{ zIndex: 2 }}
            >
              {index + 1}/{photos.length}
            </div>
          </>
        )}
      </div>

      {/* Vignettes */}
      {photos.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {photos.map((url, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              className={`shrink-0 w-14 h-10 rounded overflow-hidden border-2 transition ${
                i === index ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <img
                src={url}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                loading="lazy"
                decoding="async"
              />
            </button>
          ))}
        </div>
      )}

      <p className="text-[11px] text-muted-foreground">
        {videoObjectUrl
          ? t("vehicle_photo_preview.caption_video")
          : t("vehicle_photo_preview.caption_image")}
      </p>
      {logoError && !videoObjectUrl && (
        <p role="alert" className="text-xs text-destructive">
          {logoError}
        </p>
      )}
    </div>
  );
}
