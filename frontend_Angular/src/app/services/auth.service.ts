import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export type RolUsuario =
  | 'ADMINISTRADOR'
  | 'OPERADOR_APOYO'
  | 'COCINA'
  | 'ALBERGADO';

export interface UsuarioSesion {
  id_usuario: number;
  identificador_login: string;
  rol: RolUsuario;
}

export interface RespuestaLogin {
  status: string;
  message: string;
  token_type: string;
  access_token: string;
  expires_in: number;
  usuario: UsuarioSesion;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly http = inject(HttpClient);

  private token: string | null = null;
  private vencimiento = 0;

  readonly usuarioActual = signal<UsuarioSesion | null>(null);

  iniciarSesion(
    identificador_login: string,
    password: string
  ): Observable<RespuestaLogin> {

    return this.http.post<RespuestaLogin>(
      '/api/api_auth.php?accion=login',
      { identificador_login, password }
    ).pipe(
      tap(respuesta => {

        if (
          respuesta.status !== 'success' ||
          !respuesta.access_token ||
          !respuesta.usuario ||
          !respuesta.expires_in
        ) {
          throw new Error('Respuesta de autenticación inválida.');
        }

        this.token = respuesta.access_token;

        this.vencimiento =
          Date.now() + respuesta.expires_in * 1000;

        this.usuarioActual.set(respuesta.usuario);
      })
    );
  }

  obtenerToken(): string | null {

    if (!this.token) {
      return null;
    }

    if (Date.now() >= this.vencimiento) {
      this.cerrarSesion();
      return null;
    }

    return this.token;
  }

  estaAutenticado(): boolean {
    return this.obtenerToken() !== null;
  }

  cerrarSesion(): void {
    this.token = null;
    this.vencimiento = 0;
    this.usuarioActual.set(null);
  }
}
