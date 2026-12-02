import type { Rol } from './contratos-ticketgo';
import { Role, Roles } from './integrations/local-security/security';

export const RolesBoleteria = (...roles: Rol[]) =>
  Roles(...roles.map(rol => Role[rol]));