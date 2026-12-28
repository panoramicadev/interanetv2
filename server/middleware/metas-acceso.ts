import type { Request, Response, NextFunction } from 'express';
import { puedeEditarMetas, MENSAJE_METAS_SOLO_LECTURA } from '@shared/metas-acceso';
import type { ApiAuthRequest } from './api-auth';

/** Intranet: deja pasar solo a quien puede cambiar metas. Va después de requireAuth. */
export function requireEditarMetas(req: Request, res: Response, next: NextFunction) {
  if (puedeEditarMetas((req as any).user)) return next();
  return res.status(403).json({ message: MENSAJE_METAS_SOLO_LECTURA });
}

/** API externa y asistente: exige conexión con usuario propio; una API key no basta. */
export function requireEditarMetasExterno(req: ApiAuthRequest, res: Response, next: NextFunction) {
  if (puedeEditarMetas({ id: req.oauthUser?.userId })) return next();
  return res.status(403).json({ error: MENSAJE_METAS_SOLO_LECTURA });
}
