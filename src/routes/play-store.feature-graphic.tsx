import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Banknote, CalendarDays, Download, LoaderCircle, MapPin, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import officialLogo from "@/assets/movespot-logo.png.asset.json";
import vehiclePhoto from "@/assets/promo/poseur-fourgon-atelier.jpg";

export const Route = createFileRoute("/play-store/feature-graphic")({
  head: () => ({
    meta: [
      { title: "MoveSpot — Visuel de présentation Play Store" },
      { name: "description", content: "Visuel MoveSpot 1024 × 500 pixels pour le Play Store : publicité mobile géolocalisée." },
      { property: "og:title", content: "MoveSpot — Visuel Play Store" },
      { property: "og:description", content: "Présentation de la publicité mobile géolocalisée MoveSpot au format 1024 × 500 pixels." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow, noarchive" },
    ],
  }),
  component: FeatureGraphic,
});

function FeatureGraphic() {
  const graphic = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [ready, setReady] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const resize = () => setScale(Math.max(0.1, Math.min(1, (window.innerWidth - 32) / 1024, (window.innerHeight - 112) / 500)));
    resize();
    window.addEventListener("resize", resize);
    const element = graphic.current;
    let cancelled = false;
    const prepare = async () => {
      try {
        await document.fonts.ready;
        if (element) await Promise.all(Array.from(element.querySelectorAll("img")).map((image) => image.decode()));
        if (!cancelled) setReady(true);
      } catch {
        if (!cancelled) setError("Une image n’a pas pu être chargée. Rechargez la page.");
      }
    };
    void prepare();
    return () => { cancelled = true; window.removeEventListener("resize", resize); };
  }, []);

  const download = async () => {
    const element = graphic.current;
    if (!element || !ready || exporting) return;
    setExporting(true);
    setError("");
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(element, {
        width: 1024, height: 500, scale: 1, useCORS: true,
        backgroundColor: getComputedStyle(element).backgroundColor, logging: false,
        windowWidth: 1024, windowHeight: 500, scrollX: 0, scrollY: 0,
        onclone: (doc) => {
          const clone = doc.getElementById("movespot-feature-graphic");
          if (!clone) throw new Error("Visuel introuvable");
          clone.style.transform = "none";
          const studio = clone.closest<HTMLElement>(".play-store-studio");
          if (studio) { studio.style.position = "absolute"; studio.style.width = "1024px"; studio.style.height = "500px"; studio.style.display = "block"; }
          const frame = clone.parentElement;
          if (frame) { frame.style.width = "1024px"; frame.style.height = "500px"; }
          const night = getComputedStyle(element).getPropertyValue("--store-night");
          const white = getComputedStyle(element).getPropertyValue("--store-white");
          const border = getComputedStyle(element).getPropertyValue("--store-border");
          doc.body.style.backgroundColor = night;
          doc.body.style.color = white;
          doc.body.style.borderColor = border;
          doc.documentElement.style.backgroundColor = night;
          doc.documentElement.style.borderColor = border;
          clone.querySelectorAll("svg").forEach((svg) => {
            const computed = doc.defaultView?.getComputedStyle(svg);
            if (!computed) return;
            const color = computed.color;
            svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
            svg.setAttribute("width", String(svg.getBoundingClientRect().width));
            svg.setAttribute("height", String(svg.getBoundingClientRect().height));
            svg.setAttribute("stroke", computed.stroke === "currentcolor" ? color : computed.stroke);
            svg.setAttribute("fill", computed.fill === "currentcolor" ? color : computed.fill);
            svg.setAttribute("stroke-width", computed.strokeWidth);
            svg.style.color = color;
            svg.style.stroke = svg.getAttribute("stroke") ?? color;
            svg.style.fill = svg.getAttribute("fill") ?? "none";
            const image = doc.createElement("img");
            image.className = svg.getAttribute("class") ?? "";
            image.style.cssText = svg.style.cssText;
            svg.removeAttribute("style");
            svg.removeAttribute("class");
            image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
            image.alt = "";
            svg.replaceWith(image);
          });
          doc.querySelectorAll("[data-export-control]").forEach((control) => control.remove());
        },
      });
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Export PNG impossible")), "image/png"));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "movespot-play-store-1024x500.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("Le téléchargement a échoué. Réessayez.");
    } finally { setExporting(false); }
  };

  return (
    <main id="main-content" className="play-store-studio">
      <div className="play-graphic-frame" style={{ width: 1024 * scale, height: 500 * scale }}>
        <div ref={graphic} id="movespot-feature-graphic" className="play-graphic" style={{ transform: `scale(${scale})` }} aria-label="Visuel de présentation MoveSpot pour le Play Store">
          <div className="play-graphic-copy">
            <span className="play-graphic-bar" aria-hidden="true" />
            <div className="play-graphic-logo"><img src={officialLogo.url} crossOrigin="anonymous" alt="MoveSpot" /></div>
            <h1 className="play-graphic-tagline">Publicité mobile<br />géolocalisée</h1>
            <div className="play-graphic-badges">
              <div className="play-graphic-badge"><MapPin />GPS temps réel</div>
              <div className="play-graphic-badge"><Banknote />dès 25€/jour</div>
              <div className="play-graphic-badge"><Percent />70% reversé</div>
              <div className="play-graphic-badge"><CalendarDays />14j gratuit</div>
            </div>
          </div>
          <div className="play-graphic-visual">
            <span className="play-graphic-connection" aria-hidden="true" />
            <MapPin className="play-graphic-pin play-graphic-pin-one" aria-hidden="true" />
            <MapPin className="play-graphic-pin play-graphic-pin-two" aria-hidden="true" />
            <MapPin className="play-graphic-pin play-graphic-pin-three" aria-hidden="true" />
            <div className="play-graphic-photo">
              <img src={vehiclePhoto} alt="Illustration d’un fourgon avec covering publicitaire orange" />
              <div className="play-graphic-vinyl" />
              <div className="play-graphic-vinyl-text">VOTRE PUB ICI<small>Visible dans toute la ville.</small></div>
            </div>
          </div>
        </div>
      </div>
      <Button data-export-control disabled={!ready || exporting} onClick={() => void download()} size="lg">
        {exporting ? <LoaderCircle className="animate-spin" /> : <Download />}
        {exporting ? "Export en cours…" : "Télécharger PNG"}
      </Button>
      {error && <p data-export-control role="alert" className="play-store-error">{error}</p>}
    </main>
  );
}