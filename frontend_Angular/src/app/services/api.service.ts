import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  // GETs (Listar)
  private urlRecepcionListar = '/api/api_albergados.php?accion=listar';
  private urlComedorListar = '/api/comedor/listar';
  private urlPorteriaListar = '/api/porteria/listar';
  private urlPorteriaAlbergados = '/api/porteria/albergados';
  private urlComedorAlbergados = '/api/comedor/albergados';

  // POSTs (Insertar)
  private urlRecepcionRegistrar = '/api/api_albergados.php?accion=registrar';
  private urlSolicitarAlojamiento = '/api/api_albergados.php?accion=solicitar_alojamiento';
  private urlComedorInsertar = '/api/comedor/insertar';
  private urlPorteriaRegistrar = '/api/porteria/registrar-salida';

  // PUTs (Actualizar)
  private urlPorteriaRetorno = '/api/porteria/registrar-retorno';

  constructor(private http: HttpClient) { }

  // LISTAR
  getRecepcionDatos(): Observable<any> {
    return this.http.get(this.urlRecepcionListar);
  }

  getComedorDatos(): Observable<any> {
    return this.http.get(this.urlComedorListar);
  }
  getComedorAlbergados(): Observable<any> {
  return this.http.get(this.urlComedorAlbergados);
}
  getPorteriaDatos(): Observable<any> {
    return this.http.get(this.urlPorteriaListar);
  }
// LISTAR ALBERGADOS DESDE LA BASE LOCAL DE PORTERÍA
getPorteriaAlbergados(): Observable<any> {
  return this.http.get(this.urlPorteriaAlbergados);
}

  // REGISTRAR
  registrarAlbergado(datos: any): Observable<any> {
    return this.http.post(this.urlRecepcionRegistrar, datos);
  }
  // Solicitar alojamiento con asignación automática de habitación
  solicitarAlojamiento(datos: any): Observable<any> {
    return this.http.post(this.urlSolicitarAlojamiento, datos);
  }

  registrarConsumo(datos: any): Observable<any> {
    return this.http.post(this.urlComedorInsertar, datos);
  }

  registrarSalida(datos: any): Observable<any> {
    return this.http.post(this.urlPorteriaRegistrar, datos);
  }

  // REGISTRAR RETORNO
  registrarRetorno(idAcceso: number): Observable<any> {
    return this.http.put(`${this.urlPorteriaRetorno}/${idAcceso}`, {});
  }
}