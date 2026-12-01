import { useState } from "react";

/** Logo: bloco de cor sólida com o emoji da águia. Não depende de nenhuma imagem. */
export function Eagle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Águia">
      <rect width="64" height="64" rx="12" className="fill-primary" />
      <text x="32" y="34" fontSize="40" textAnchor="middle" dominantBaseline="central">
        🦅
      </text>
    </svg>
  );
}

/** Foto de um grupo ou canal; se não existir ou falhar ao carregar, mostra a águia. */
export function ListingPhoto({ src, alt, eagleClassName }: { src: string | null; alt: string; eagleClassName: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <Eagle className={eagleClassName} />;
  return <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" onError={() => setFailed(true)} />;
}

/** Esconde uma imagem que não carregou, em vez de deixar o ícone de imagem quebrada. */
export function hideBrokenImage(e: { currentTarget: HTMLImageElement }) {
  e.currentTarget.style.display = "none";
}
