/**
 * CotizadorPage — catálogo público para cotizar (/catalogo y /cotizador).
 *
 * Mismo diseño que la tienda (/tienda): encabezado con buscador, banner a todo
 * el ancho, barra de categorías y etiquetas, y la grilla de tarjetas. Pero acá
 * no hay precios ni carro: cada producto se suma a "Mi cotización" de a una
 * unidad (VENTA_POR_UNIDAD_COTIZADOR_WEB), no por bulto como en la tienda.
 * No pide iniciar sesión.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { QuoteProvider, useQuote } from '@/contexts/QuoteContext';
import ProductCardExpandable from '@/components/shared/ProductCardExpandable';
import CotizadorProductDetail from '@/components/cotizador/CotizadorProductDetail';
import CotizadorQuotePanel from '@/components/cotizador/CotizadorQuotePanel';
import CotizadorContactForm from '@/components/cotizador/CotizadorContactForm';
import CotizadorFooter from '@/components/cotizador/CotizadorFooter';
import CustomColorButton from '@/components/shared/CustomColorButton';
import { useIsMobile } from '@/hooks/use-mobile';
import { rutaCatalogo } from '@/lib/slug-producto';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  Search, X, FileText, ChevronDown, Check, Grid3X3,
  Package, CircleDollarSign, Truck, ShieldCheck, Volume2, VolumeX,
} from 'lucide-react';

interface TopbarConfig {
  phone?: { value: string; visible: boolean };
  email?: { value: string; visible: boolean };
  address?: { value: string; visible: boolean };
  customText?: { value: string; visible: boolean };
}

async function leer<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

/** Lo que se ofrece al cotizar; va en la franja de arriba del encabezado. */
const VENTAJAS = [
  { Icono: CircleDollarSign, texto: 'Facilidades de pago' },
  { Icono: Truck, texto: 'Despachos a todo Chile' },
  { Icono: ShieldCheck, texto: 'Sin registro necesario' },
];

// Videos de Panorámica (YouTube): parten solos, sin sonido, uno tras otro y vuelven a
// empezar, sin controles. Se muestran ENTEROS (traen textos que no se pueden cortar).
const VIDEOS_BANNER = ['2DGhws22k58', 'h_IrS_InNNk', 'e291J3QGYD4', 'VPH8iH0nSRg'];

const ORIGEN_VIDEO = 'https://www.youtube-nocookie.com';

const PARAMS_VIDEO = {
  enablejsapi: '1',
  mute: '1',
  controls: '0',
  disablekb: '1',
  modestbranding: '1',
  playsinline: '1',
  rel: '0',
  iv_load_policy: '3',
  cc_load_policy: '0',
};

/**
 * Dos reproductores que se turnan, para que el paso de un video al otro sea directo:
 * mientras uno se ve, el otro deja el siguiente video cargado y escondido. 2,5 s antes
 * de que termine el que se ve, parte el otro y, apenas corre, se cruzan. Ninguno se
 * pausa ni llega al final, porque YouTube pone su título, sus botones, "Más videos" y
 * su logo encima en esos casos. (Al partir cada video YouTube igual muestra su título
 * unos segundos: eso no se puede apagar.)
 * Todo por el canal de mensajes del reproductor (enablejsapi), sin scripts extra.
 */
function VideoDeFondo() {
  const refA = useRef<HTMLIFrameElement>(null);
  const refB = useRef<HTMLIFrameElement>(null);
  const [activo, setActivo] = useState(0); // cuál de los dos se ve
  // El que sale se queda entero DEBAJO mientras aparece el que entra: si los dos se
  // desvanecieran a la vez, por un instante se vería lo que hay detrás.
  const [saliendo, setSaliendo] = useState<number | null>(null);
  const [listo, setListo] = useState(false); // el primer video ya está corriendo
  const [sinPortada, setSinPortada] = useState(false);
  // Los navegadores no dejan partir un video con sonido: arranca mudo y la persona
  // activa la música con el botón. Solo suena el que se ve; el escondido va siempre mudo.
  const [conSonido, setConSonido] = useState(false);
  const alternarSonidoRef = useRef<(activar: boolean) => void>(() => {});

  useEffect(() => {
    const refs = [refA, refB];
    const total = VIDEOS_BANNER.length;
    const nuevo = (video: number) => ({ video, dur: 0, t: 0, reproduciendo: false });
    const estado = [nuevo(0), nuevo(1 % total)];
    let visible = 0;
    let cambiando = false;
    let sonido = false;
    let reintento: ReturnType<typeof setTimeout> | undefined;

    const enviar = (i: number, func: string, args: unknown[] = []) =>
      refs[i].current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), ORIGEN_VIDEO);

    alternarSonidoRef.current = (activar: boolean) => {
      sonido = activar;
      if (activar) {
        enviar(visible, 'unMute');
        enviar(visible, 'setVolume', [100]);
      } else {
        enviar(visible, 'mute');
      }
    };

    const cruzar = (entra: number) => {
      cambiando = false;
      clearTimeout(reintento);
      const sale = visible;
      visible = entra;
      setSaliendo(sale);
      setActivo(entra);
      setTimeout(() => setSaliendo(null), 500); // el cruce dura 300 ms
      // La música pasa al que entra
      if (sonido) {
        enviar(entra, 'unMute');
        enviar(entra, 'setVolume', [100]);
        enviar(sale, 'mute');
      }
      // Pasado el cruce, el que salió deja cargado el que viene después
      setTimeout(() => {
        estado[sale] = nuevo((estado[entra].video + 1) % total);
        enviar(sale, 'cueVideoById', [VIDEOS_BANNER[estado[sale].video], 0]);
      }, 800);
    };

    const alRecibir = (e: MessageEvent) => {
      if (e.origin !== ORIGEN_VIDEO) return;
      const i = refs.findIndex(r => r.current?.contentWindow === e.source);
      if (i < 0) return;
      let data: any;
      try { data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const info = data?.info;
      if (!info || (data.event !== 'infoDelivery' && data.event !== 'initialDelivery')) return;

      const s = estado[i];
      if (typeof info.duration === 'number' && info.duration > 0 && info.duration !== s.dur) {
        s.dur = info.duration;
        // Sin subtítulos: algunos videos los traen activados por su cuenta. YouTube los
        // aplica con un poco de atraso, por eso se insiste un momento después.
        const sinSubtitulos = () => {
          enviar(i, 'setOption', ['captions', 'track', {}]);
          enviar(i, 'unloadModule', ['captions']);
          enviar(i, 'unloadModule', ['cc']);
        };
        sinSubtitulos();
        setTimeout(sinSubtitulos, 1500);
        setTimeout(sinSubtitulos, 4000);
      }
      if (typeof info.currentTime === 'number') s.t = info.currentTime;
      const termino = info.playerState === 0;
      if (typeof info.playerState === 'number') s.reproduciendo = info.playerState === 1;

      // El primer video arrancó: se muestra
      if (i === visible && s.reproduciendo && s.t > 0.2) setListo(true);

      if (i !== visible) {
        // El siguiente ya corre: se cruzan. (El escondido queda solo cargado, nunca se
        // pausa: si se pausa y vuelve a partir, YouTube muestra sus botones y su título.)
        if (cambiando && s.reproduciendo && s.t > 0.1) cruzar(i);
        return;
      }

      // Se acaba el que se ve: parte el otro (el que se ve sigue corriendo hasta el cruce).
      // Se parte 2,5 s antes del final para que el siguiente alcance a cargar.
      if (!cambiando && ((s.dur > 0 && s.dur - s.t < 2.5) || termino)) {
        cambiando = true;
        enviar(1 - i, 'playVideo');
        // Si el otro no responde, el mismo video vuelve a empezar
        reintento = setTimeout(() => {
          if (!cambiando) return;
          cambiando = false;
          enviar(visible, 'seekTo', [0, true]);
          enviar(visible, 'playVideo');
        }, 6000);
      }
      // Llegó al final sin que el otro alcanzara a correr: se cruza igual, para no
      // dejar la pantalla final de YouTube a la vista
      if (cambiando && termino) cruzar(1 - i);
    };
    window.addEventListener('message', alRecibir);
    // El reproductor escondido a veces ignora la primera orden de partir: mientras se
    // espera el cambio, se le insiste.
    const insistir = setInterval(() => {
      const oculto = 1 - visible;
      if (cambiando && !estado[oculto].reproduciendo) enviar(oculto, 'playVideo');
    }, 600);
    return () => {
      window.removeEventListener('message', alRecibir);
      clearTimeout(reintento);
      clearInterval(insistir);
    };
  }, []);

  const escuchar = (ref: React.RefObject<HTMLIFrameElement>) =>
    ref.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'listening', id: 'banner', channel: 'widget' }), ORIGEN_VIDEO);

  const src = (video: string, autoplay: boolean) =>
    `${ORIGEN_VIDEO}/embed/${video}?${new URLSearchParams({
      ...PARAMS_VIDEO,
      autoplay: autoplay ? '1' : '0',
      origin: window.location.origin,
    })}`;

  const clases = (i: number) =>
    `absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none border-0
     w-[max(100cqw,177.78cqh)] h-[max(100cqh,56.25cqw)] transition-opacity duration-300
     ${listo && activo === i ? 'opacity-100 z-10' : saliendo === i ? 'opacity-100 z-0' : 'opacity-0 z-0'}`;

  return (
    <div className="absolute inset-0 motion-reduce:hidden">
      {/* Mientras parte el primer video se ve su propia portada */}
      {!sinPortada && (
        <img
          src={`https://i.ytimg.com/vi/${VIDEOS_BANNER[0]}/maxresdefault.jpg`}
          alt=""
          aria-hidden="true"
          onError={() => setSinPortada(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <iframe
        ref={refA}
        src={src(VIDEOS_BANNER[0], true)}
        title="Video Panorámica"
        allow="autoplay; encrypted-media"
        tabIndex={-1}
        aria-hidden="true"
        onLoad={() => escuchar(refA)}
        className={clases(0)}
      />
      {VIDEOS_BANNER.length > 1 && (
        <iframe
          ref={refB}
          src={src(VIDEOS_BANNER[1], false)}
          title="Video Panorámica (siguiente)"
          allow="autoplay; encrypted-media"
          tabIndex={-1}
          aria-hidden="true"
          onLoad={() => escuchar(refB)}
          className={clases(1)}
        />
      )}
      {listo && (
        <button
          type="button"
          onClick={() => {
            const activar = !conSonido;
            setConSonido(activar);
            alternarSonidoRef.current(activar);
          }}
          aria-label={conSonido ? 'Silenciar video' : 'Activar sonido del video'}
          aria-pressed={conSonido}
          className="absolute left-3 bottom-3 md:left-4 md:bottom-4 z-20 flex items-center gap-1.5 h-9 pl-2.5 pr-3 rounded-full bg-black/55 hover:bg-black/70 text-white text-xs font-semibold backdrop-blur-sm transition-colors"
          data-testid="banner-sonido"
        >
          {conSonido ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          <span>{conSonido ? 'Silenciar' : 'Activar sonido'}</span>
        </button>
      )}
    </div>
  );
}

/** Los videos de Panorámica, en una sección propia al final de la página. */
function SeccionVideos() {
  return (
    <section className="w-full bg-white" data-testid="seccion-videos">
      <div className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 pb-10 md:pb-14">
        {/* En celular el video va a todo el ancho y recto; desde tablet, con bordes redondeados */}
        <div className="relative w-full aspect-video sm:rounded-2xl overflow-hidden bg-gray-900 shadow-xl [transform:translateZ(0)] [container-type:size]">
          <VideoDeFondo />
        </div>
      </div>
    </section>
  );
}

/**
 * Banner del catálogo, armado en la página (antes era una imagen subida desde
 * el administrador). A la izquierda, el Esmalte Copper vertiendo pintura, pegado
 * arriba para que el chorro parezca caer desde el encabezado; a la derecha el
 * texto. En celular, la foto arriba y el texto abajo. Las imágenes están en
 * client/public/catalogo/.
 */
function BannerCotizacion() {
  return (
    <section className="relative w-full bg-white border-b border-gray-100 overflow-hidden" data-testid="banner-catalogo">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&display=swap');
        .cz-display { font-family: 'Montserrat', 'Inter', system-ui, sans-serif; }
        @keyframes cz-entra-texto  { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        .cz-texto  { animation: cz-entra-texto .8s .25s cubic-bezier(.2,.8,.2,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .cz-texto { animation: none; }
        }
      `}</style>
      <style>{`
        /* El chorro de pintura sale por arriba de la foto: la foto va pegada al borde de
           arriba y el vaivén gira desde la esquina del chorro y solo sube (lo que sube se
           esconde bajo el encabezado), así nunca se ve el corte de la foto. */
        @keyframes cz-flota { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-8px) rotate(-1.5deg); } }
        .cz-flota { animation: cz-flota 6s ease-in-out infinite; transform-origin: 72% 0; }
        @media (prefers-reduced-motion: reduce) { .cz-flota { animation: none; } }
      `}</style>
      <div className="relative max-w-7xl mx-auto grid md:grid-cols-[52%_1fr] md:items-center">
        {/* El Esmalte Copper vertiendo pintura, a la izquierda (en celular, arriba). La foto
            tiene fondo blanco y se funde con la página. (El video quedó al final.) */}
        <div className="flex justify-end md:justify-center items-start self-start pl-6 pr-0 pb-2 md:px-6 md:pb-6 lg:px-8 lg:pb-8">
          <img
            src="/catalogo/esmalte-copper-vertido.webp"
            alt="Esmalte al Agua Copper de Panorámica"
            fetchPriority="high"
            decoding="async"
            className="cz-flota w-[95%] sm:w-[72%] md:w-full max-w-[560px] h-auto"
          />
        </div>

        <div className="cz-texto relative z-10 flex flex-col justify-center text-center md:text-left px-5 py-7 sm:px-8 md:px-8 lg:px-10 xl:px-14 md:py-6">
          {/* Misma receta que las secciones de pinturaspanoramica.cl: etiqueta de color,
              título Montserrat Black en negro y color, y botón con borde. */}

          <h2 className="cz-display font-black uppercase leading-[0.95] text-gray-950">
            <span className="block text-[22px] sm:text-[28px] md:text-[2.2vw] 2xl:text-[38px]">Solicita tu</span>
            <span className="block text-[#fd6301] text-[34px] sm:text-[46px] md:text-[3.6vw] 2xl:text-[62px] my-1 lg:my-1.5">
              Cotización<br />mayorista
            </span>
            <span className="block text-[22px] sm:text-[28px] md:text-[2.2vw] 2xl:text-[38px]">en minutos</span>
          </h2>

          <p className="mt-4 lg:mt-6 max-w-xl mx-auto md:mx-0 text-sm sm:text-base lg:text-lg leading-snug text-gray-700">
            Explora nuestro catálogo completo de productos, selecciona las cantidades que necesitas y{' '}
            <strong className="font-semibold text-gray-900">recibe una cotización personalizada directamente en tu correo.</strong>
          </p>

          <a
            href="#catalogo"
            onClick={e => {
              e.preventDefault();
              document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="cz-display mt-6 lg:mt-8 self-center md:self-start inline-flex items-center h-11 px-7 rounded-full border-2 border-gray-950 bg-gray-950 text-xs lg:text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-black/20 hover:bg-[#fd6301] hover:border-[#fd6301] transition-colors"
          >
            Ver productos
          </a>
        </div>
      </div>
    </section>
  );
}

/** Botón "Mi cotización", en el lugar del carro de la tienda. */
function BotonCotizacion({ onClick }: { onClick: () => void }) {
  const { state } = useQuote();
  const total = state.itemCount;
  return (
    <button
      onClick={onClick}
      className="relative flex items-center gap-2 h-10 px-2 lg:px-3 rounded-2xl text-gray-700 hover:bg-[#fd6301]/10 hover:text-[#fd6301] transition-colors"
      aria-label="Mi cotización"
      data-testid="button-mi-cotizacion"
    >
      <span className="relative">
        <FileText className="h-6 w-6" />
        {total > 0 && (
          <span className="absolute -top-2 -right-2 bg-[#fd6301] text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white tabular-nums">
            {total > 99 ? '99+' : total}
          </span>
        )}
      </span>
      <span className="hidden lg:inline text-sm font-bold whitespace-nowrap">Mi cotización</span>
    </button>
  );
}

function CotizadorContent() {
  const isMobile = useIsMobile();

  // ?buscar= llega desde el buscador de la página de producto
  const [searchTerm, setSearchTerm] = useState(() => new URLSearchParams(window.location.search).get('buscar') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showCategoriesDropdown, setShowCategoriesDropdown] = useState(false);
  const [quotePanelOpen, setQuotePanelOpen] = useState(false);
  const [contactFormOpen, setContactFormOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<any>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  // La barra de filtros se pega justo bajo el encabezado, que cambia de alto
  // (en celular el logo va en su propia fila): se mide en vez de fijarlo.
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  // En celular la barra de familias también queda pegada arriba: se descuenta al bajar a los productos
  const barraRef = useRef<HTMLElement>(null);
  const [altoBarra, setAltoBarra] = useState(0);
  useEffect(() => {
    const el = barraRef.current;
    if (!el) { setAltoBarra(0); return; }
    const medir = () => setAltoBarra(el.offsetHeight);
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile]);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const medir = () => setHeaderHeight(el.offsetHeight);
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Datos públicos ──
  const { data: config } = useQuery<any>({
    queryKey: ['/api/b2c/config'],
    queryFn: () => leer('/api/b2c/config'),
    staleTime: 5 * 60 * 1000,
  });

  const { data: topbar } = useQuery<TopbarConfig>({
    queryKey: ['/api/ecommerce/topbar-config'],
    queryFn: () => leer('/api/ecommerce/topbar-config'),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const { data: categoriesData } = useQuery<{ categories: string[] }>({
    queryKey: ['/api/b2c/catalog/categories'],
    queryFn: () => leer('/api/b2c/catalog/categories'),
    staleTime: 5 * 60 * 1000,
  });

  // Orden de las categorías de la tienda, para que las dos páginas se lean igual
  const { data: ordenTienda = [] } = useQuery<string[]>({
    queryKey: ['/api/store/categories'],
    queryFn: () => leer('/api/store/categories'),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const { data: adminTags = [] } = useQuery<{ name: string; color: string }[]>({
    queryKey: ['/api/store/tags'],
    queryFn: () => leer('/api/store/tags'),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  // La búsqueda la resuelve el servidor (busca también por código, color y descripción).
  // La familia y la etiqueta se filtran acá, sobre lo que ya llegó: cambiar de familia es
  // instantáneo y no deja la lista en blanco esperando al servidor. Al buscar, la lista
  // anterior queda a la vista hasta que llega la nueva.
  const { data: catalogData, isLoading, isFetching } = useQuery<{ catalog: any[] }>({
    queryKey: ['/api/b2c/catalog', debouncedSearch, 'all'],
    queryFn: () => leer(debouncedSearch ? `/api/b2c/catalog?search=${encodeURIComponent(debouncedSearch)}` : '/api/b2c/catalog'),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });

  // Catálogo completo, para contar etiquetas sin importar el filtro
  const { data: fullCatalogData } = useQuery<{ catalog: any[] }>({
    queryKey: ['/api/b2c/catalog', '', 'all'],
    queryFn: () => leer('/api/b2c/catalog'),
    staleTime: 30_000,
  });

  // Las mismas familias que la tienda: las que se definen en Productos > Categorías,
  // en ese orden. Un producto sin una de ellas asignada (como en la tienda) sale
  // solo en "Todos". Si esa lista no llega, se muestran las del catálogo.
  const categories = useMemo(() => {
    const lista = categoriesData?.categories || [];
    if (ordenTienda.length > 0) return ordenTienda.filter(c => lista.includes(c));
    return [...lista].sort((a, b) => a.localeCompare(b, 'es'));
  }, [categoriesData, ordenTienda]);

  const conteoFamilia = useMemo(() => {
    const cuenta = new Map<string, number>();
    (fullCatalogData?.catalog || []).forEach(p => {
      (p.categories || []).forEach((c: string) => cuenta.set(c, (cuenta.get(c) || 0) + 1));
    });
    return cuenta;
  }, [fullCatalogData]);
  const totalCatalogo = fullCatalogData?.catalog?.length ?? 0;

  const products = useMemo(() => {
    let lista = catalogData?.catalog || [];
    if (selectedCategory !== 'all') lista = lista.filter(p => (p.categories || []).includes(selectedCategory));
    if (selectedTag) lista = lista.filter(p => (p.tags || []).includes(selectedTag));
    return lista;
  }, [catalogData, selectedCategory, selectedTag]);

  const cambiarBusqueda = (valor: string) => {
    setSearchTerm(valor);
    if (valor) {
      setSelectedCategory('all');
      setSelectedTag(null);
    }
  };

  const limpiarFiltros = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedTag(null);
  };

  const elegirFamilia = (familia: string) => {
    setSelectedCategory(familia);
    setSelectedTag(null);
    // Después de que la lista se vuelve a dibujar con la familia elegida
    setTimeout(() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' }), 0);
  };


  const abrirCotizacion = () => setQuotePanelOpen(true);
  const buscando = searchTerm !== debouncedSearch || (isFetching && !!debouncedSearch);

  const textoCorto = topbar?.customText?.visible && topbar.customText.value ? topbar.customText.value : null;

  return (
    <div className="min-h-screen bg-white">
      {/* Animación del botón "Catálogo" (escritorio) y "Catálogo" (celular): un brillo
          que lo cruza y un pulso de luz naranja, para que llame la atención */}
      <style>{`
        @keyframes cz-catalogo-brillo { 0%, 55% { transform: translateX(-120%) skewX(-20deg); } 85%, 100% { transform: translateX(320%) skewX(-20deg); } }
        @keyframes cz-catalogo-pulso { 0%, 100% { box-shadow: 0 4px 10px -2px rgba(253,99,1,.35), 0 0 0 0 rgba(253,99,1,.45); } 50% { box-shadow: 0 4px 10px -2px rgba(253,99,1,.35), 0 0 0 6px rgba(253,99,1,0); } }
        .cz-catalogo { animation: cz-catalogo-pulso 2.4s ease-in-out infinite; }
        .cz-catalogo-brillo { animation: cz-catalogo-brillo 3.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .cz-catalogo, .cz-catalogo-brillo { animation: none; } }
      `}</style>
      {/* ═══ Encabezado ═══ */}
      <header ref={headerRef} className="bg-white sticky top-0 z-50 border-b border-gray-100">
        {/* Franja de arriba, en fondo negro a todo el ancho: lo que se ofrece al cotizar */}
        <div className="bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Las ventajas, centradas y bien separadas */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-x-10 gap-y-1.5 py-2 text-[10px] sm:text-[11px] md:text-[13px] text-gray-200">
            {/* En celular van en una sola línea: letra más chica y sin íconos si no caben */}
            <ul className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-5 md:gap-x-10 gap-y-1.5">
              {VENTAJAS.map(({ Icono, texto }) => (
                <li key={texto} className="flex items-center gap-1.5 whitespace-nowrap">
                  <Icono className="hidden min-[400px]:block h-3.5 w-3.5 md:h-4 md:w-4 flex-shrink-0" />
                  {texto}
                </li>
              ))}
            </ul>
            {/* Texto opcional que se configura en la barra superior de la tienda */}
            {textoCorto && (
              <span className="text-[#fd6301] font-semibold text-center">{textoCorto}</span>
            )}
          </div>
        </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Logo, buscador y acciones */}
          <div className="flex flex-wrap md:flex-nowrap items-center justify-between py-2 md:py-3 gap-x-2 gap-y-2 md:gap-4">
            <div className="w-full md:w-auto flex justify-center md:justify-start flex-shrink-0">
              <a
                href={rutaCatalogo()}
                onClick={e => {
                  // Ya estamos en el catálogo: vuelve arriba y limpia filtros sin recargar la página
                  e.preventDefault();
                  limpiarFiltros();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center flex-shrink-0 group"
                aria-label="Catálogo"
              >
                <img
                  src="/catalogo/market-panoramica.png"
                  alt="Market Panorámica"
                  className="h-12 md:h-14 w-auto transition-transform group-hover:scale-[1.02]"
                />
              </a>
            </div>

            <div className="flex-1 md:max-w-xl mx-1 md:mx-0">
              <div className="relative w-full group">
                {buscando ? (
                  <div className="absolute left-3 md:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 md:h-4 md:w-4 border-2 border-[#fd6301] border-t-transparent rounded-full animate-spin z-10" />
                ) : (
                  <Search className="absolute left-3 md:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 md:h-4 md:w-4 text-gray-400 group-focus-within:text-[#fd6301] transition-colors z-10 pointer-events-none" />
                )}
                <input
                  type="search"
                  value={searchTerm}
                  onChange={e => cambiarBusqueda(e.target.value)}
                  placeholder={isMobile ? 'Buscar productos...' : 'Buscar productos...'}
                  aria-label="Buscar productos"
                  className="w-full h-9 md:h-10 pl-8 md:pl-10 pr-9 md:pr-[13.5rem] text-xs md:text-sm rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-white focus:bg-white focus:outline-none focus:border-[#fd6301] focus:ring-2 focus:ring-[#fd6301]/10 transition-all shadow-sm [&::-webkit-search-cancel-button]:hidden"
                  data-testid="input-search-catalogo"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 md:right-[13.75rem] top-1/2 -translate-y-1/2 h-4 w-4 md:h-5 md:w-5 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-gray-500 transition-colors z-10"
                    aria-label="Borrar búsqueda"
                  >
                    <X className="h-2.5 w-2.5 md:h-3 md:w-3" />
                  </button>
                )}

                {/* Menú desplegable de familias, al final del buscador (en celular va en la barra de abajo) */}
                <div className="hidden md:block absolute right-1 top-1 bottom-1 w-[13rem]">
                  {/* modal={false}: el menú no bloquea la página mientras se cierra, así el
                      salto a los productos ocurre al tiro y no queda "pegado". */}
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <button
                        className="cz-catalogo relative overflow-hidden h-full w-full flex items-center justify-between gap-2 pl-3 pr-2.5 rounded-lg bg-[#fd6301] text-xs font-bold text-white shadow-md shadow-orange-500/30 hover:bg-[#e35400] data-[state=open]:bg-[#e35400] transition-colors"
                        data-testid="menu-familias"
                      >
                        {/* Llama la atención: un brillo que cruza y un pulso de luz naranja */}
                        <span
                          aria-hidden="true"
                          className="cz-catalogo-brillo pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                        />
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Grid3X3 className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="truncate uppercase tracking-wide">{selectedCategory === 'all' ? 'Catálogo' : selectedCategory}</span>
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 flex-shrink-0" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      sideOffset={8}
                      onCloseAutoFocus={e => e.preventDefault()}
                      className="w-64 rounded-xl p-1.5 shadow-xl border-gray-200/80"
                    >
                      {[{ id: 'all', texto: 'Todas las familias', total: totalCatalogo }, ...categories.map(c => ({ id: c, texto: c, total: conteoFamilia.get(c) || 0 }))].map(({ id, texto, total }) => {
                        const activa = selectedCategory === id && !selectedTag;
                        return (
                          <DropdownMenuItem
                            key={id}
                            onSelect={() => elegirFamilia(id)}
                            className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${activa ? 'bg-orange-50 text-[#fd6301] focus:bg-orange-50 focus:text-[#fd6301]' : 'text-gray-700'}`}
                          >
                            <span className="truncate">{texto}</span>
                            <span className="flex items-center gap-1.5 flex-shrink-0">
                              {total > 0 && <span className={`text-[10px] tabular-nums ${activa ? 'text-[#fd6301]' : 'text-gray-400'}`}>{total}</span>}
                              {activa && <Check className="h-3.5 w-3.5" />}
                            </span>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <CustomColorButton variant={isMobile ? 'icon' : 'compact'} />
              <BotonCotizacion onClick={abrirCotizacion} />
            </div>
          </div>
        </div>
      </header>

      {/* ═══ Banner a todo el ancho (se esconde al buscar o al filtrar por familia) ═══ */}
      {!searchTerm && selectedCategory === 'all' && !selectedTag && <BannerCotizacion />}

      {/* ═══ Barra de familias y etiquetas: solo en celular, donde el menú del buscador no cabe ═══ */}
      {isMobile && (
      <section
        ref={barraRef}
        data-sin-brillo=""
        className="bg-white border-b border-gray-100 sticky z-40"
        style={{ top: `${headerHeight}px` }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
          <div className="flex items-center gap-2">
              <div className="flex flex-col gap-2 w-full">
                <div className="w-full relative">
                  <button
                    onClick={() => setShowCategoriesDropdown(v => !v)}
                    // Igual que el botón "Catálogo" del escritorio: naranjo y animado
                    className={`cz-catalogo relative overflow-hidden h-10 w-full text-xs font-bold uppercase tracking-wide rounded-xl gap-1.5 flex items-center justify-between px-3 text-white transition-colors duration-300 ${
                      showCategoriesDropdown ? 'bg-[#e35400]' : 'bg-[#fd6301]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="cz-catalogo-brillo pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                    />
                    <span className="relative flex items-center gap-1.5 min-w-0">
                      <Grid3X3 className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{selectedCategory === 'all' ? 'Catálogo' : selectedCategory}</span>
                      <span className="tabular-nums font-semibold text-white/80">· {products.length}</span>
                    </span>
                    <ChevronDown className={`relative h-4 w-4 flex-shrink-0 transition-transform duration-300 ${showCategoriesDropdown ? 'rotate-180' : ''}`} />
                  </button>

                  <div
                    className="overflow-hidden transition-all duration-300 ease-in-out"
                    style={{
                      maxHeight: showCategoriesDropdown ? `${(categories.length + 1) * 44 + 40}px` : '0px',
                      opacity: showCategoriesDropdown ? 1 : 0,
                    }}
                  >
                    <div className="pt-2 pb-1">
                      <div className="bg-white rounded-xl border border-gray-100 shadow-lg shadow-gray-200/50 overflow-hidden">
                        {['all', ...categories].map(cat => {
                          const activa = selectedCategory === cat && !selectedTag;
                          return (
                            <button
                              key={cat}
                              onClick={() => {
                                setSelectedCategory(cat);
                                setSelectedTag(null);
                                setShowCategoriesDropdown(false);
                                // Sin el banner la página cambia de alto: vuelve arriba para ver los productos desde el primero
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-bold transition-colors border-l-[3px] ${
                                activa
                                  ? 'bg-gradient-to-r from-orange-50 to-amber-50 text-[#fd6301] border-l-[#fd6301]'
                                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border-l-transparent'
                              }`}
                            >
                              <span>{cat === 'all' ? 'Todas las categorías' : cat}</span>
                              {activa && <Check className="h-3.5 w-3.5 text-[#fd6301]" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

              </div>
          </div>
        </div>
      </section>
      )}

      {/* ═══ Productos ═══ (los botones "Ver productos" y el menú de familias bajan hasta acá) */}
      <section
        id="catalogo"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
        style={{ scrollMarginTop: `${headerHeight + altoBarra}px` }}
      >
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-pulse text-gray-500 mb-4">Cargando productos...</div>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No se encontraron productos</h3>
            <p className="text-gray-500 mb-4">Intenta cambiar la búsqueda o la categoría seleccionada.</p>
            <button
              onClick={limpiarFiltros}
              className="h-10 px-4 rounded-2xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:border-orange-200 hover:text-[#fd6301] transition-colors"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {products.map(product => (
              <ProductCardExpandable
                key={product.genericName}
                mode="cotizador"
                product={product}
                adminTags={adminTags}
                onViewDetail={setDetailProduct}
                onOpenQuotePanel={abrirCotizacion}
              />
            ))}
          </div>
        )}
      </section>

      {/* ═══ Videos de Panorámica, al final de la página (se esconden al buscar o filtrar) ═══ */}
      {!searchTerm && selectedCategory === 'all' && !selectedTag && <SeccionVideos />}

      <CotizadorFooter config={config} />

      {/* ═══ Cotización, datos de contacto y detalle ═══ */}
      <CotizadorQuotePanel
        open={quotePanelOpen}
        onClose={() => setQuotePanelOpen(false)}
        onSubmit={() => { setQuotePanelOpen(false); setContactFormOpen(true); }}
      />
      <CotizadorContactForm
        open={contactFormOpen}
        onClose={() => setContactFormOpen(false)}
      />
      <CotizadorProductDetail
        product={detailProduct}
        open={!!detailProduct}
        onClose={() => setDetailProduct(null)}
        onOpenQuotePanel={abrirCotizacion}
      />
    </div>
  );
}

// La cotización tiene su propio estado, aparte del carro de la tienda
export default function CotizadorPage() {
  return (
    <QuoteProvider>
      <CotizadorContent />
    </QuoteProvider>
  );
}
