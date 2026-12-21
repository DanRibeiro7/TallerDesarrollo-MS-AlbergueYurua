import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-autoservicio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './autoservicio.component.html',
  styleUrl: './autoservicio.component.css'
})
export class AutoservicioComponent {

  solicitud = {
    dni: '',
    nombres: '',
    apellidos: '',
    tipo: 'Estudiante',
    comunidad_origen: '',
    id_paciente_vinculado: null as number | null
  };

  enviando = false;
  mensaje = '';
  error = '';
  habitacionAsignada: string | null = null;

  constructor(private api: ApiService) {}

  solicitarAlojamiento(): void {
    if (this.enviando) return;

    this.mensaje = '';
    this.error = '';
    this.habitacionAsignada = null;

    if (!/^\d{8}$/.test(this.solicitud.dni)) {
      this.error = 'El DNI debe contener 8 dígitos.';
      return;
    }

    if (!this.solicitud.nombres.trim() ||
        !this.solicitud.apellidos.trim()) {
      this.error = 'Ingrese sus nombres y apellidos.';
      return;
    }

    if (this.solicitud.tipo === 'Acompañante' &&
        !this.solicitud.id_paciente_vinculado) {
      this.error = 'Debe indicar el ID del paciente al que acompaña.';
      return;
    }

    const datos = {
      ...this.solicitud,
      id_paciente_vinculado:
        this.solicitud.tipo === 'Acompañante'
          ? this.solicitud.id_paciente_vinculado
          : null
    };

    this.enviando = true;

    this.api.solicitarAlojamiento(datos).subscribe({
      next: (respuesta: any) => {
        this.mensaje = respuesta.message;
        this.habitacionAsignada = respuesta.numero_cuarto != null
        ? String(respuesta.numero_cuarto)
        : null;
        this.enviando = false;
      },
      error: (err: any) => {
        this.error = err.error?.message ||
          'No se pudo procesar la solicitud.';
        this.enviando = false;
      }
    });
  }
}
