// Entrada del Mapa de Mercado: prepara sus tablas, trae los datos la primera vez y mantiene la sincronización.
import { q, migrar, normalizarEtapas, sacarComerciales } from "./db.js";
import { aplicarSemillas, aplicarRuts } from "./seed.js";
import { migrarFe, semillaFe } from "./ferreteria.js";
import { estaVacio, traerDatos } from "./traspaso.js";
import { sincronizarYAvisar, ubicarNuevos } from "./api.js";

export { atenderMapa } from "./api.js";
export { usarFuentes } from "./sync.js";

const SIN_DATOS = "El Mapa de Mercado todavía no tiene sus datos en la intranet. Falta hacer el traspaso.";

// Con SKIP_DB_BOOTSTRAP=1 (intranet local mirando la base real) no se crea ni cambia nada:
// solo se revisa si las tablas ya están. Con MAPA_DATABASE_URL es una base de prueba y sí se prepara.
const soloMirar = () => process.env.SKIP_DB_BOOTSTRAP === "1" && !process.env.MAPA_DATABASE_URL;

async function preparar() {
  if (soloMirar()) {
    const { rows } = await q("select to_regclass('mapa.obras') is not null and to_regclass('mapa.locales') is not null hay");
    return rows[0].hay && !(await estaVacio()) ? { listo: true } : { listo: false, aviso: SIN_DATOS };
  }
  await migrar();
  await migrarFe();
  if (await estaVacio()) {
    const origen = process.env.MAPA_ORIGEN_DATABASE_URL;
    // Sin la base antigua no se cargan los archivos iniciales: quedarían obras viejas, sin visitas ni cambios,
    // y el traspaso ya no encontraría la base vacía.
    if (!origen) return { listo: false, aviso: SIN_DATOS };
    const conteo = await traerDatos(origen);
    if (conteo) console.log("✅ [MAPA] Datos traídos de la base antigua:", JSON.stringify(conteo));
  }
  await aplicarSemillas();
  await aplicarRuts();
  await normalizarEtapas();
  await sacarComerciales();
  await semillaFe();
  return { listo: true };
}

let enCurso = null, estado = null, hasta = 0;
/** Prepara el mapa una vez. Si algo falla, el resto de la intranet sigue y se reintenta al minuto. */
export async function prepararMapa() {
  if (estado?.listo || (estado && Date.now() < hasta)) return estado;
  if (!enCurso) enCurso = preparar()
    .catch((e) => { console.error("❌ [MAPA] No se pudo preparar:", e.message); return { listo: false, aviso: "El mapa no está disponible en este momento. Intenta de nuevo en unos minutos." }; })
    .then((r) => { estado = r; hasta = Date.now() + 60_000; enCurso = null; return r; });
  return enCurso;
}

/** Tareas de fondo: ubica las direcciones pendientes y trae clientes y ventas cada 5 minutos. */
export async function iniciarTareasMapa() {
  if (soloMirar()) return;
  const vuelta = async () => {
    try {
      if (!(await prepararMapa()).listo) return;
      const r = await sincronizarYAvisar();
      if (!r.ok) console.error("⚠️ [MAPA] Sincronización:", r.error);
    } catch (e) { console.error("⚠️ [MAPA] Sincronización:", e.message); }
  };
  await vuelta();
  if (estado?.listo) ubicarNuevos();
  setInterval(vuelta, 5 * 60_000).unref();
}
