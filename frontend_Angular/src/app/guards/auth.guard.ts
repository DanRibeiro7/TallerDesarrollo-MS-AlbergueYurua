import { inject } from '@angular/core';
import {
  CanActivateFn,
  Router
} from '@angular/router';

import {
  AuthService,
  RolUsuario
} from '../services/auth.service';

export const authGuard: CanActivateFn = (route) => {

  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.estaAutenticado()) {
    return router.createUrlTree(['/login']);
  }

  const rol = auth.usuarioActual()?.rol;

  const rolesPermitidos =
    route.data['roles'] as RolUsuario[] | undefined;

  if (
    rol &&
    rolesPermitidos?.includes(rol)
  ) {
    return true;
  }

  const destinos: Record<RolUsuario, string> = {
    ADMINISTRADOR: '/recepcion',
    OPERADOR_APOYO: '/porteria',
    COCINA: '/comedor',
    ALBERGADO: '/autoservicio'
  };

  return router.createUrlTree([
    rol ? (destinos[rol] ?? '/login') : '/login'
  ]);
};
