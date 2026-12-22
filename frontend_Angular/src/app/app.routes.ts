import { Routes } from '@angular/router';

import { RecepcionComponent } from './components/recepcion/recepcion.component';
import { ComedorComponent } from './components/comedor/comedor.component';
import { PorteriaComponent } from './components/porteria/porteria.component';
import { AutoservicioComponent } from './components/autoservicio/autoservicio.component';
import { LoginComponent } from './components/login/login.component';

import { authGuard } from './guards/auth.guard';

export const routes: Routes = [

  {
    path: 'login',
    component: LoginComponent
  },

  {
    path: 'recepcion',
    component: RecepcionComponent,
    canActivate: [authGuard],
    data: {
      roles: ['ADMINISTRADOR']
    }
  },

  {
    path: 'comedor',
    component: ComedorComponent,
    canActivate: [authGuard],
    data: {
      roles: ['ADMINISTRADOR', 'COCINA']
    }
  },

  {
    path: 'porteria',
    component: PorteriaComponent,
    canActivate: [authGuard],
    data: {
      roles: ['ADMINISTRADOR', 'OPERADOR_APOYO']
    }
  },

  {
    path: 'autoservicio',
    component: AutoservicioComponent
  },

  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },

  {
    path: '**',
    redirectTo: '/login'
  }
];
