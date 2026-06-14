import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stock-import',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './stock-import.component.html',
  styleUrls: ['./stock-import.component.scss'],
})
export class StockImportComponent {
  symbol = '';
  jsonText = '';
  result: any;
  error: string | null = null;
  isLoading = false;

  startDate = '';
  endDate = '';
  generatedUrl = '';
  showUrlGenerated = false;

  constructor(private http: HttpClient) {}

  generateYahooUrl() {
    if (!this.symbol) {
      this.error = 'Please enter a stock symbol';
      return;
    }

    let url = `https://query2.finance.yahoo.com/v8/finance/chart/${this.symbol}?interval=1d`;

    if (this.startDate || this.endDate) {
      if (this.startDate) {
        const startTimestamp = Math.floor(
          new Date(this.startDate).getTime() / 1000,
        );
        url += `&period1=${startTimestamp}`;
      }

      if (this.endDate) {
        const endTimestamp = Math.floor(
          new Date(this.endDate).getTime() / 1000,
        );
        url += `&period2=${endTimestamp}`;
      }
    }

    this.generatedUrl = url;
    this.showUrlGenerated = true;
    this.error = null;
  }

  copyUrlToClipboard() {
    navigator.clipboard.writeText(this.generatedUrl).then(() => {
      alert('URL copied to clipboard!');
    });
  }

  importStock() {
    if (!this.symbol || !this.jsonText) {
      this.error = 'Please enter both stock symbol and JSON data';
      return;
    }

    this.isLoading = true;
    this.error = null;
    this.result = null;

    this.http
      .post('http://localhost:3000/api/stocks/import', {
        symbol: this.symbol,
        rawJson: this.jsonText,
        startDate: this.startDate || null,
        endDate: this.endDate || null,
      })
      .subscribe({
        next: (res) => {
          this.result = res;
          this.isLoading = false;
          this.jsonText = '';
        },
        error: (err) => {
          this.error = err.error?.message || err.message || 'Import failed';
          this.isLoading = false;
          console.error(err);
        },
      });
  }

  getResultJson(): string {
    try {
      return JSON.stringify(this.result, null, 2);
    } catch (e) {
      return String(this.result);
    }
  }
}
