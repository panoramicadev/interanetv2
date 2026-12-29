import type { IncomingMessage, ServerResponse } from "http";
import type { SegmentoMapa } from "../../shared/permissions";

export interface IdentidadMapa { email: string; nombre: string; admin: boolean; segmento: SegmentoMapa | null }
export interface FuentesMapa {
  clientesEnSeguimiento(vendedorId: string): Promise<any[]>;
  topClientes90(filtro: { vendedor?: string; segmento?: string }): Promise<Array<{ clientName: string; totalSales: number; transactionCount: number }>>;
  buscarCliente(nombre: string): Promise<{ nokoen: string; rten: string | null; cmen: string | null } | null>;
}
export function usarFuentes(f: FuentesMapa): void;
export function prepararMapa(): Promise<{ listo: boolean; aviso?: string }>;
export function iniciarTareasMapa(): Promise<void>;
export function atenderMapa(req: IncomingMessage, res: ServerResponse, identidad: IdentidadMapa): Promise<void>;
