import { inject } from '@angular/core';
import {
  HttpInterceptorFn
} from '@angular/common/http';

import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const auth = inject(AuthService);

  // Adjuntar el JWT únicamente a las APIs del sistema.
  // No enviarlo durante el inicio de sesión.
  if (
    !req.url.startsWith('/api/') ||
    req.url.startsWith('/api/api_auth.php')
  ) {
    return next(req);
  }

  const token = auth.obtenerToken();

  if (!token) {
    return next(req);
  }

  const peticionAutenticada = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(peticionAutenticada);
};
