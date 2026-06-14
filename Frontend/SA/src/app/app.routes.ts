import { Routes } from '@angular/router';
import { StockImportComponent } from './stock-import/stock-import.component';
import { StockChartComponent } from './stock-chart/stock-chart.component';

export const routes: Routes = [
  {
    path: 'stock-import',
    component: StockImportComponent,
  },
  {
    path: 'stock-chart',
    component: StockChartComponent,
  },
  {
    path: '',
    redirectTo: 'stock-chart',
    pathMatch: 'full',
  },
];
