import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

import {
  AuthService,
  RolUsuario
} from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="login">
      <h2>Iniciar sesión</h2>
      <p>Sistema Albergue Municipal de Yurúa</p>

      <form (ngSubmit)="ingresar()" #formLogin="ngForm">

        <label for="usuario">Usuario</label>
        <input
          id="usuario"
          name="usuario"
          type="text"
          [(ngModel)]="identificadorLogin"
          autocomplete="username"
          required
        />

        <label for="password">Contraseña</label>
        <input
          id="password"
          name="password"
          type="password"
          [(ngModel)]="password"
          autocomplete="current-password"
          required
        />

        @if (mensajeError) {
          <p class="error" role="alert">{{ mensajeError }}</p>
        }

        <button
          type="submit"
          [disabled]="enviando || formLogin.invalid"
        >
          {{ enviando ? 'Ingresando...' : 'Ingresar' }}
        </button>
      </form>
    </section>
  `,
  styles: [`
    .login {
      max-width: 400px;
      margin: 45px auto;
      padding: 28px;
      border: 1px solid #ddd;
      border-radius: 10px;
    }

    label {
      display: block;
      margin-top: 15px;
      font-weight: 600;
    }

    input {
      width: 100%;
      box-sizing: border-box;
      padding: 10px;
      margin-top: 6px;
    }

    button {
      width: 100%;
      padding: 12px;
      margin-top: 22px;
      cursor: pointer;
    }

    .error {
      color: #b00020;
    }
  `]
})
export class LoginComponent {

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  identificadorLogin = '';
  password = '';
  enviando = false;
  mensajeError = '';

  ingresar(): void {
    const login = this.identificadorLogin.trim();

    if (!login || !this.password || this.enviando) {
      return;
    }

    this.enviando = true;
    this.mensajeError = '';

    this.auth.iniciarSesion(login, this.password).subscribe({
      next: (respuesta) => {
        this.password = '';
        this.enviando = false;

        const destinos: Record<RolUsuario, string> = {
          ADMINISTRADOR: '/recepcion',
          OPERADOR_APOYO: '/porteria',
          COCINA: '/comedor',
          ALBERGADO: '/autoservicio'
        };

        void this.router.navigateByUrl(
          destinos[respuesta.usuario.rol]
        );
      },

      error: (error: HttpErrorResponse) => {
        this.enviando = false;
        this.password = '';

        if (error.status === 401) {
          this.mensajeError = 'Usuario o contraseña incorrectos.';
        } else if (error.status === 403) {
          this.mensajeError = 'La cuenta no está habilitada.';
        } else {
          this.mensajeError =
            'No se pudo iniciar sesión. Verifique el servicio.';
        }
      }
    });
  }
}
