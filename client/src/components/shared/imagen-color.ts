import type { Acabado } from './ColorSwatch';

// Imagen de muestra para el círculo de color de un producto: la madera teñida
// (Stain, Barniz Marino) se reconoce mejor por foto que por un color plano. Las imágenes
// viven en client/public/colores/<producto>/<color>.webp (recortadas a la bola,
// 240 px). Un color sin imagen sigue usando el color de la pantonera o la paleta.

const IMAGENES_DE_COLOR: Record<string, Record<string, string>> = {
  STAIN: {
    ALERCE: '/colores/stain/alerce.webp',
    ARBOLEDA: '/colores/stain/arboleda.webp',
    CAOBA: '/colores/stain/caoba.webp',
    'CASTAÑO': '/colores/stain/castano.webp',
    ENCINA: '/colores/stain/encina.webp',
    NATURAL: '/colores/stain/natural.webp',
    NEGRO: '/colores/stain/negro.webp',
    NOGAL: '/colores/stain/nogal.webp',
    'PALO ROSA': '/colores/stain/palo-rosa.webp',
    ROBLE: '/colores/stain/roble.webp',
    VERDE: '/colores/stain/verde.webp',
  },
  // Recorte del centro de la gota de madera (sin el brillo blanco).
  'BARNIZ MARINO': {
    ALERCE: '/colores/barniz-marino/alerce.webp',
    CAOBA: '/colores/barniz-marino/caoba.webp',
    MAPLE: '/colores/barniz-marino/maple.webp',
    NATURAL: '/colores/barniz-marino/natural.webp',
    NOGAL: '/colores/barniz-marino/nogal.webp',
    ROBLE: '/colores/barniz-marino/roble.webp',
  },
  // Recorte de la gota que aparece sobre el tarro. Solo el Vitroplus: otros
  // productos "INCOLORO" (como el Sellador Hidrorepelente) siguen con su color.
  VITROPLUS: {
    INCOLORO: '/colores/vitroplus/incoloro.webp',
  },
  // Muestras con textura del Catálogo Panorámica 2026 (plancha de techo y madera).
  'ZINC ACRYL': {
    VERDE: '/colores/zinc-acryl/verde.webp',
    GRIS: '/colores/zinc-acryl/gris.webp',
    ROJO: '/colores/zinc-acryl/rojo.webp',
    BLANCO: '/colores/zinc-acryl/blanco.webp',
    NEGRO: '/colores/zinc-acryl/negro.webp',
  },
  'FIBRO COPPER': {
    ROBLE: '/colores/fibro-copper/roble.webp',
    'GRIS OSCURO': '/colores/fibro-copper/gris-oscuro.webp',
    CHOCOLATE: '/colores/fibro-copper/chocolate.webp',
    NEGRO: '/colores/fibro-copper/negro.webp',
    CANELA: '/colores/fibro-copper/canela.webp',
    'CASA MAQUINA': '/colores/fibro-copper/casa-maquina.webp',
    'AZUL CANADA': '/colores/fibro-copper/azul-canada.webp',
    'CASTAÑO': '/colores/fibro-copper/castano.webp',
    CAOBA: '/colores/fibro-copper/caoba.webp',
  },
};

export function imagenDeColor(producto: string | undefined, color: string | undefined): string | null {
  if (!producto || !color) return null;
  const porColor = IMAGENES_DE_COLOR[producto.trim().toUpperCase()];
  return porColor?.[color.trim().toUpperCase()] ?? null;
}

// Colores lisos del Catálogo Panorámica 2026, medidos en cada muestra impresa,
// con el brillo que indica la ficha del producto. Van por producto (no por
// nombre de color) porque el mismo nombre cambia de tono entre productos.
// Los colores sin muestra en el catálogo (bases, NARANJO, OCRE...) siguen con
// la pantonera o la paleta.
const COLORES_DE_CATALOGO: Record<string, { acabado: Acabado; colores: Record<string, string> }> = {
  'OLEO BRILLANTE': {
    acabado: 'brillante',
    colores: {
      VERDE: '#526B54', AMARILLO: '#FDBB57', AZUL: '#0078A2', BERMELLON: '#C1554B', CREMA: '#E7C6A6',
      CAFE: '#775D53', BLANCO: '#EEEEEE', GRIS: '#828782', NEGRO: '#161616',
    },
  },
  'ESMALTE SINTETICO': {
    acabado: 'brillante',
    colores: {
      VERDE: '#526B54', AMARILLO: '#FCB959', AZUL: '#0078A2', BERMELLON: '#BF564B', GRIS: '#828782',
      CAFE: '#775D53', BLANCO: '#EEEEEE', NEGRO: '#161616',
    },
  },
  'ESMALTE ANTICORROSIVO DOBLE ACCIÓN': {
    acabado: 'semibrillo',
    colores: { VERDE: '#68725D', ROJO: '#A1554C', GRIS: '#757778', BLANCO: '#EEEEEE', NEGRO: '#161616' },
  },
  'ANTICORROSIVO ESTRUCTURAL': {
    acabado: 'mate',
    colores: { VERDE: '#68725D', ROJO: '#A1554C', GRIS: '#757778', BLANCO: '#EEEEEE', NEGRO: '#161616' },
  },
  'ESMALTE AL AGUA COPPER': {
    acabado: 'semibrillo',
    colores: {
      'GLACIAR AUSTRAL': '#CEE4E9', 'BUENAS VIBRAS': '#AAC5CB', 'CENIZA ACTIVA': '#C7CFD0',
      'TOQUE CREATIVO': '#EFCA9B', 'BOSQUE ENCANTADO': '#64787A', 'CALIDA CALMA': '#DFD8DD',
      'MISTERIO COSMICO': '#8C97A5', 'SUR MAGICO': '#C0D2C9', 'ROJO JAPON': '#B86454',
      'LINO SUAVE': '#EBE4D4', 'BLANCO NACAR': '#E9DBC8', 'AZUL COLONIAL': '#5299B2',
      'BLANCO INVIERNO': '#E3E6DD', 'AMARILLO REY': '#FEC65B', 'ROJO COLONIAL': '#9D665D',
      CAFE: '#775D53', 'ROSADO TULIPAN': '#BF799A', DAMASCO: '#EBBEA1', PISTACHO: '#CAD08B',
      'AMARILLO TOPACIO': '#FDB85E', BLANCO: '#EEEEEE', NEGRO: '#161616',
    },
  },
  'LATEX SUPER CUBRIENTE': { acabado: 'mate', colores: { BLANCO: '#EEEEEE' } },
  // En el catálogo figura como "Ecovit Tráfico".
  'ECOVIT PLUS PISOS Y DEMARCACION': {
    acabado: 'brillante',
    colores: { AMARILLO: '#FFB63E', BLANCO: '#EEEEEE', GRIS: '#646668' },
  },
};

export function colorDeCatalogo(
  producto: string | undefined,
  color: string | undefined,
): { hex: string; acabado: Acabado } | null {
  if (!producto || !color) return null;
  const ficha = COLORES_DE_CATALOGO[producto.trim().toUpperCase()];
  const hex = ficha?.colores[color.trim().toUpperCase()];
  return ficha && hex ? { hex, acabado: ficha.acabado } : null;
}
