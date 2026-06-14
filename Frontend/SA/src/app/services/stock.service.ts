import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class StockService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  // Get list of available stock symbols
  getStocksList(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/stocks-list`);
  }

  // Get stock history data for a symbol
  getStockChartData(symbol: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/stocks/chart/${symbol}`);
  }
}
