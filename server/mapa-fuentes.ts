/**
 * Lo que el Mapa de Mercado lee de la intranet: el CRM, la venta de 90 días y los
 * clientes. Son las mismas consultas que antes pedía por fuera con una llave.
 */
import { and, desc, eq, sql } from "drizzle-orm";
import { clients, crmSeguimientoClientes } from "../shared/schema";
import { ubicacionCanonicaDe } from "../shared/chile-geo";
import { db } from "./db";
import { storage } from "./storage";
import type { FuentesMapa } from "./mapa/index.js";

const LIMITE_CLIENTES = 200;

const fechaLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const fuentesMapa: FuentesMapa = {
  async clientesEnSeguimiento(vendedorId) {
    const filas = await db
      .select({
        id: crmSeguimientoClientes.id,
        nombre: crmSeguimientoClientes.nombre,
        empresa: crmSeguimientoClientes.empresa,
        rut: crmSeguimientoClientes.rut,
        region: crmSeguimientoClientes.region,
        comuna: crmSeguimientoClientes.comuna,
        estado: crmSeguimientoClientes.estado,
        prioridad: crmSeguimientoClientes.prioridad,
        notas: crmSeguimientoClientes.notas,
        contactoEncargado: crmSeguimientoClientes.contactoEncargado,
        ultimoContacto: crmSeguimientoClientes.ultimoContacto,
        active: crmSeguimientoClientes.active,
        linkedComuna: clients.comuna,
        linkedProvincia: clients.provincia,
      })
      .from(crmSeguimientoClientes)
      .leftJoin(clients, eq(crmSeguimientoClientes.clienteId, clients.id))
      .where(and(eq(crmSeguimientoClientes.active, true), eq(crmSeguimientoClientes.vendedorId, vendedorId)))
      .orderBy(desc(crmSeguimientoClientes.updatedAt))
      .limit(500);
    return filas.map((f) => ({ ...f, ultimoContacto: f.ultimoContacto?.toISOString() ?? null, ...ubicacionCanonicaDe(f) }));
  },

  async topClientes90({ vendedor, segmento }) {
    const hoy = new Date();
    const desde = new Date(hoy);
    desde.setDate(desde.getDate() - 90);
    const r = await storage.getTopClients(LIMITE_CLIENTES, fechaLocal(desde), fechaLocal(hoy), vendedor, segmento);
    return r.items;
  },

  async buscarCliente(nombre) {
    const [c] = await db
      .select({ nokoen: clients.nokoen, rten: clients.rten, cmen: clients.cmen })
      .from(clients)
      .where(sql`upper(regexp_replace(trim(${clients.nokoen}), '\\s+', ' ', 'g')) = ${nombre.toUpperCase().replace(/\s+/g, " ").trim()}`)
      .limit(1);
    return c ?? null;
  },
};
