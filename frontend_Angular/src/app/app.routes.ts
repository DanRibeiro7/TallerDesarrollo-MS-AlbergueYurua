
import { Routes } from '@angular/router';
import { RecepcionComponent } from './components/recepcion/recepcion.component';
import { ComedorComponent } from './components/comedor/comedor.component';
import { PorteriaComponent } from './components/porteria/porteria.component';
import { AutoservicioComponent } from './components/autoservicio/autoservicio.component';

export const routes: Routes = [
  { path: 'recepcion', component: RecepcionComponent },
  { path: 'comedor', component: ComedorComponent },
  { path: 'porteria', component: PorteriaComponent },
  { path: 'autoservicio', component: AutoservicioComponent },
  { path: '', redirectTo: '/recepcion', pathMatch: 'full' }
];
