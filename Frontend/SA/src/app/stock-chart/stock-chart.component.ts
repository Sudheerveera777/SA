import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { StockService } from '../services/stock.service';
import {
  createChart,
  ColorType,
  IChartApi,
  ISeriesApi,
  UTCTimestamp,
} from 'lightweight-charts';

@Component({
  selector: 'app-stock-chart',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './stock-chart.component.html',
  styleUrls: ['./stock-chart.component.scss'],
})
export class StockChartComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('chartContainer') chartContainer!: ElementRef<HTMLDivElement>;

  stockList: string[] = [];
  selectedSymbol: string = '';
  chartData: any = null;
  isLoading = false;
  error: string | null = null;

  // Chart instances
  chart: IChartApi | null = null;
  candlestickSeries: ISeriesApi<'Candlestick'> | null = null;
  volumeSeries: ISeriesApi<'Histogram'> | null = null;

  // Data
  displayedData: any[] = [];
  sortColumn: string = 'trade_date';
  sortAscending: boolean = false;

  // Statistics
  highestClose = 0;
  lowestClose = 0;
  averageClose = 0;
  totalVolume = 0;

  constructor(private stockService: StockService) {}

  ngOnInit() {
    this.loadStocksList();
  }

  ngAfterViewInit() {
    // Initialize chart after view is ready
  }

  loadStocksList() {
    this.stockService.getStocksList().subscribe({
      next: (symbols) => {
        this.stockList = symbols;
      },
      error: (err) => {
        console.error('Failed to load stocks list:', err);
        this.error = 'Failed to load stocks list';
      },
    });
  }

  onStockSelected() {
    if (!this.selectedSymbol) {
      this.chartData = null;
      this.displayedData = [];
      this.destroyChart();
      return;
    }

    this.isLoading = true;
    this.error = null;

    this.stockService.getStockChartData(this.selectedSymbol).subscribe({
      next: (data) => {
        this.chartData = data;
        // Ensure numeric values are actually numbers
        this.displayedData = data.data.map((item: any) => ({
          ...item,
          open_price: Number(item.open_price) || 0,
          high_price: Number(item.high_price) || 0,
          low_price: Number(item.low_price) || 0,
          close_price: Number(item.close_price) || 0,
          volume: Number(item.volume) || 0,
        }));
        this.sortBy(this.sortColumn);
        this.calculateStatistics();
        this.isLoading = false;

        // Initialize chart after data is loaded
        setTimeout(() => this.initializeChart(), 100);
      },
      error: (err) => {
        console.error('Failed to load chart data:', err);
        this.error = err.error?.error || 'Failed to load stock data';
        this.isLoading = false;
      },
    });
  }

  initializeChart() {
    if (!this.chartContainer || !this.displayedData.length) return;

    // Destroy existing chart
    this.destroyChart();

    // Create chart
    this.chart = createChart(this.chartContainer.nativeElement, {
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#333333',
      },
      width: this.chartContainer.nativeElement.clientWidth,
      height: 500,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
    });

    // Add candlestick series
    this.candlestickSeries = this.chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderDownColor: '#ef5350',
      borderUpColor: '#26a69a',
      wickDownColor: '#ef5350',
      wickUpColor: '#26a69a',
    });

    // Add volume series
    this.volumeSeries = this.chart.addHistogramSeries({
      color: '#1f77d2',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: 'volume',
    });

    this.chart.priceScale('volume').applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });

    // Format and set data
    const candleData = this.displayedData.map((item: any) => ({
      time: this.dateToUTC(item.trade_date),
      open: item.open_price,
      high: item.high_price,
      low: item.low_price,
      close: item.close_price,
    }));

    const volumeData = this.displayedData.map((item: any) => ({
      time: this.dateToUTC(item.trade_date),
      value: item.volume,
      color:
        item.close_price >= item.open_price
          ? 'rgba(38, 166, 154, 0.3)'
          : 'rgba(239, 83, 80, 0.3)',
    }));

    this.candlestickSeries.setData(candleData);
    this.volumeSeries.setData(volumeData);

    // Fit content
    this.chart.timeScale().fitContent();

    // Handle window resize
    window.addEventListener('resize', () => this.handleResize());
  }

  handleResize() {
    if (!this.chart || !this.chartContainer) return;

    const container = this.chartContainer.nativeElement;
    this.chart.applyOptions({
      width: container.clientWidth,
      height: 500,
    });
  }

  destroyChart() {
    if (this.chart) {
      this.chart.remove();
      this.chart = null;
      this.candlestickSeries = null;
      this.volumeSeries = null;
    }
  }

  dateToUTC(dateString: string): UTCTimestamp {
    const date = new Date(dateString);
    return (date.getTime() / 1000) as UTCTimestamp;
  }

  calculateStatistics() {
    if (!this.displayedData || !this.displayedData.length) {
      this.highestClose = 0;
      this.lowestClose = 0;
      this.averageClose = 0;
      this.totalVolume = 0;
      return;
    }

    const closePrices = this.displayedData
      .map((d: any) => Number(d.close_price))
      .filter((p: number) => !isNaN(p) && p !== null && p !== undefined);

    const volumes = this.displayedData
      .map((d: any) => Number(d.volume))
      .filter((v: number) => !isNaN(v) && v !== null && v !== undefined);

    if (closePrices.length > 0) {
      this.highestClose = Math.max(...closePrices);
      this.lowestClose = Math.min(...closePrices);
      this.averageClose =
        closePrices.reduce((a: number, b: number) => a + b, 0) /
        closePrices.length;
    } else {
      this.highestClose = 0;
      this.lowestClose = 0;
      this.averageClose = 0;
    }

    this.totalVolume =
      volumes.length > 0
        ? volumes.reduce((a: number, b: number) => a + b, 0)
        : 0;
  }

  sortBy(column: string) {
    if (this.sortColumn === column) {
      this.sortAscending = !this.sortAscending;
    } else {
      this.sortColumn = column;
      this.sortAscending = true;
    }

    this.displayedData.sort((a: any, b: any) => {
      let aVal = a[column];
      let bVal = b[column];

      if (aVal === null) aVal = 0;
      if (bVal === null) bVal = 0;

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return this.sortAscending ? comparison : -comparison;
    });
  }

  getPriceClass(closePrice: number, openPrice: number): string {
    if (closePrice > openPrice) return 'up';
    if (closePrice < openPrice) return 'down';
    return 'neutral';
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    // dateString is already in YYYY-MM-DD format from database
    return dateString;
  }

  ngOnDestroy() {
    this.destroyChart();
    window.removeEventListener('resize', () => this.handleResize());
  }
}
