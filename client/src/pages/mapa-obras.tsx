import { useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * Mapa de Mercado (Construcción, Ferretería e Industrial).
 *
 * Es una aplicación aparte que la intranet sirve bajo /mapa-obras-app con la
 * misma sesión (ver server/routes-mapa-obras.ts). Ocupa toda la pantalla: en
 * celular descuenta los 3.5rem que el layout reserva para el botón del menú.
 */
export default function MapaObrasPage() {
  const [cargando, setCargando] = useState(true);
  return (
    <div className="relative h-[calc(100dvh-3.5rem-env(safe-area-inset-bottom))] lg:h-[100dvh] bg-white dark:bg-slate-900">
      {cargando && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#fd6301]" />
        </div>
      )}
      <iframe
        src="/mapa-obras-app/"
        title="Mapa de Mercado"
        allow="geolocation; clipboard-write"
        onLoad={() => setCargando(false)}
        className="relative block h-full w-full border-0"
        data-testid="iframe-mapa-obras"
      />
    </div>
  );
}
