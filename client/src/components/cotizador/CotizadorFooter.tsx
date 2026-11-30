import { Truck, Clock, MapPin } from 'lucide-react';

interface Props {
  config?: {
    siteName?: string;
    // Se sigue recibiendo, pero el pie ya no muestra contacto ni enlaces de tienda
    contactInfo?: { phone?: string; email?: string; whatsapp?: string } | null;
  };
}

/** Pie del cotizador: logo, cómo se despacha y derechos. */
export default function CotizadorFooter({ config }: Props) {
  return (
    <footer className="bg-slate-950 text-slate-400 mt-16">
      <div className="max-w-7xl mx-auto px-4 pt-12 pb-8">
        <div className="grid gap-10 sm:grid-cols-2 sm:items-center">
          {/* Logo grande y centrado en su mitad (en celular, centrado arriba) */}
          <div className="flex justify-center">
            <img src="/panoramica-logo-white.png" alt={config?.siteName || 'Pinturas Panorámica'} className="h-16 md:h-20 w-auto" />
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-4">Despacho</h3>
            <ul className="space-y-2.5 text-sm">
              <li className="flex gap-2"><Truck className="w-4 h-4 text-[#fd6301] flex-shrink-0 mt-0.5" />Envío gratis en Temuco</li>
              <li className="flex gap-2"><Clock className="w-4 h-4 text-[#fd6301] flex-shrink-0 mt-0.5" />Pedidos hasta las 12:00 salen el mismo día</li>
              <li className="flex gap-2"><MapPin className="w-4 h-4 text-[#fd6301] flex-shrink-0 mt-0.5" />A domicilio o a obra</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 text-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {config?.siteName || 'Pinturas Panorámica'}. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
