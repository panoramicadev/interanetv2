/**
 * Mapa de Mercado como módulo de la intranet.
 *
 * El código del mapa vive en server/mapa y sus tablas en el esquema "mapa" de la
 * misma base. Acá se decide quién entra: hace falta la sesión de la intranet, un
 * rol con mapa y el permiso del módulo. El administrador ve los tres mapas;
 * supervisores y vendedores, solo el segmento que tienen en la intranet, con las
 * regiones que tengan asignadas dentro del mapa.
 */
import type { Express } from "express";
import { sql } from "drizzle-orm";
import { ROLES_MAPA_OBRAS, segmentoMapaDe } from "../shared/permissions";
import { userHasPermission } from "./permissions";
import { db } from "./db";
import { fuentesMapa } from "./mapa-fuentes";
import { atenderMapa, prepararMapa, usarFuentes } from "./mapa/index.js";

const PREFIJO = "/mapa-obras-app";
const METODOS = new Set(["GET", "HEAD", "POST", "PATCH", "DELETE"]);

/**
 * Vendedores de Ferretería vigentes (pedido del usuario, dic-2026): los que en los
 * últimos 3 meses hicieron al menos el 80% de su venta en ese segmento. Así no se
 * cuela quien es de otro segmento y facturó una venta suelta a una ferretería.
 */
let vendedoresFerreteria: { nombres: string[]; hasta: number } | null = null;
async function obtenerVendedoresFerreteria(): Promise<string[]> {
  if (vendedoresFerreteria && vendedoresFerreteria.hasta > Date.now()) return vendedoresFerreteria.nombres;
  const r: any = await db.execute(sql`
    select nokofu
    from ventas.fact_ventas
    where feemdo >= current_date - interval '3 months' and nokofu is not null
    group by nokofu
    having sum(case when upper(trim(noruen)) = 'FERRETERIAS' then monto else 0 end) > 0
       and sum(case when upper(trim(noruen)) = 'FERRETERIAS' then monto else 0 end) >= 0.8 * sum(monto)
    order by nokofu`);
  const nombres = ((r.rows ?? r) as any[]).map((f) => String(f.nokofu).trim());
  vendedoresFerreteria = { nombres, hasta: Date.now() + 60 * 60_000 };
  return nombres;
}

export function registerMapaObrasRoutes(app: Express) {
  usarFuentes(fuentesMapa);

  app.use(PREFIJO, async (req: any, res) => {
    const esApi = req.path.startsWith("/api/");
    const rechazar = (status: number, mensaje: string) => {
      if (esApi) return res.status(status).json({ error: mensaje });
      return res
        .status(status)
        .type("html")
        .send(`<!doctype html><meta charset="utf-8"><p style="font:16px system-ui;text-align:center;margin:18vh auto 0;max-width:420px;padding:0 20px">${mensaje}</p>`);
    };

    try {
      if (!req.isAuthenticated?.()) return rechazar(401, "Tu sesión venció. Vuelve a entrar a la intranet.");
      if (!ROLES_MAPA_OBRAS.includes(req.user.role) || !(await userHasPermission(req.user, "mapa_obras"))) {
        return rechazar(403, "No tienes habilitado el Mapa de Mercado.");
      }
      if (!METODOS.has(req.method)) return rechazar(404, "No encontrado.");
      const admin = req.user.role === "admin";
      const segmento = admin ? null : segmentoMapaDe(req.user.email, req.user.assignedSegment);
      if (!admin && !segmento) {
        return rechazar(403, "Tu usuario no tiene un segmento con mapa. Pide a un administrador que te asigne Construcción, Ferreterías o Industrial.");
      }
      if (req.method === "GET" && req.path === "/api/vendedores-ferreteria") {
        if (!admin && segmento !== "ferreteria") return rechazar(403, "Tu usuario no ve el mapa de Ferretería.");
        res.setHeader("Cache-Control", "no-store");
        return res.json({ vendedores: await obtenerVendedoresFerreteria() });
      }
      // Sin la barra final, las imágenes y enlaces del mapa apuntarían fuera del prefijo.
      if (req.originalUrl.split("?")[0] === PREFIJO) return res.redirect(302, `${PREFIJO}/`);

      // Exigir JSON impide que un formulario de otro sitio escriba acá.
      if (req.method === "POST" || req.method === "PATCH") {
        const traeCuerpo = Number(req.headers["content-length"] || 0) > 0 || !!req.headers["transfer-encoding"];
        if (traeCuerpo && !req.is("application/json")) return rechazar(415, "Formato no admitido.");
      }

      const { listo, aviso } = await prepararMapa();
      if (!listo) return rechazar(503, aviso || "El mapa no está disponible en este momento.");

      await atenderMapa(req, res, {
        email: String(req.user.email || "").trim().toLowerCase(),
        nombre: [req.user.firstName, req.user.lastName].filter(Boolean).join(" ") || req.user.salespersonName || req.user.email,
        admin,
        segmento,
      });
    } catch (error: any) {
      console.error("❌ [MAPA]", error?.message);
      if (res.headersSent) return res.destroy();
      return rechazar(500, "El mapa no responde en este momento. Intenta de nuevo en unos minutos.");
    }
  });
}
