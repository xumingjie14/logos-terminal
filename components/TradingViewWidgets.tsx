import React, { useEffect, useRef, memo } from 'react';

interface TickerWidgetProps {
  symbols?: { proName: string; title: string }[];
}

export const TickerTape: React.FC<TickerWidgetProps> = memo(({ symbols }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = ''; // Clear previous

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      symbols: symbols || [
        { proName: "BINANCE:SOLUSDT", title: "SOL" },
        { proName: "BINANCE:BTCUSDT", title: "BTC" },
        { proName: "BINANCE:ETHUSDT", title: "ETH" },
        { proName: "NASDAQ:IBIT", title: "IBIT" },
        { proName: "TVC:VIX", title: "VIX" },
        { proName: "OANDA:XAUUSD", title: "GOLD" },
        { proName: "TVC:US10Y", title: "US10Y" }
      ],
      showSymbolLogo: true,
      colorTheme: "dark",
      isTransparent: false,
      displayMode: "adaptive",
      locale: "zh_CN"
    });
    containerRef.current.appendChild(script);
  }, [symbols]);

  return (
    <div className="tradingview-widget-container" ref={containerRef}>
      <div className="tradingview-widget-container__widget"></div>
    </div>
  );
});

interface SingleQuoteProps {
  symbol: string;
}

export const SingleQuoteWidget: React.FC<SingleQuoteProps> = memo(({ symbol }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-single-quote.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      symbol: symbol,
      width: "100%",
      isTransparent: false, // Changed to false to force dark background
      colorTheme: "dark",
      locale: "zh_CN"
    });
    containerRef.current.appendChild(script);
  }, [symbol]);

  return (
    <div className="h-[110px] rounded-lg overflow-hidden border border-gray-700 bg-card" ref={containerRef}>
      <div className="tradingview-widget-container h-full">
        <div className="tradingview-widget-container__widget"></div>
      </div>
    </div>
  );
});

interface MiniChartProps {
  symbol: string;
  dateRange?: string;
}

export const MiniChartWidget: React.FC<MiniChartProps> = memo(({ symbol, dateRange = "12M" }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      symbol: symbol,
      width: "100%",
      height: "100%",
      locale: "zh_CN",
      dateRange: dateRange,
      colorTheme: "dark",
      isTransparent: false, // Changed to false to force dark background
      autosize: true,
      largeChartUrl: ""
    });
    containerRef.current.appendChild(script);
  }, [symbol, dateRange]);

  return (
    <div className="w-full h-full" ref={containerRef}>
      <div className="tradingview-widget-container h-full">
        <div className="tradingview-widget-container__widget"></div>
      </div>
    </div>
  );
});

interface TechAnalysisProps {
  symbol: string;
}

export const TechAnalysisWidget: React.FC<TechAnalysisProps> = memo(({ symbol }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      interval: "1D",
      width: "100%",
      isTransparent: false, // Changed to false to force dark background
      height: "100%",
      symbol: symbol,
      showIntervalTabs: true,
      displayMode: "single",
      locale: "zh_CN",
      colorTheme: "dark"
    });
    containerRef.current.appendChild(script);
  }, [symbol]);

  return (
    <div className="w-full h-full" ref={containerRef}>
      <div className="tradingview-widget-container h-full">
        <div className="tradingview-widget-container__widget"></div>
      </div>
    </div>
  );
});

export const CalendarWidget: React.FC = memo(() => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      colorTheme: "dark",
      isTransparent: false, // Changed to false to force dark background
      width: "100%",
      height: "100%",
      locale: "zh_CN",
      importanceFilter: "0,1",
      countryFilter: "us"
    });
    containerRef.current.appendChild(script);
  }, []);

  return (
    <div className="w-full h-full" ref={containerRef}>
      <div className="tradingview-widget-container h-full">
        <div className="tradingview-widget-container__widget"></div>
      </div>
    </div>
  );
});

// --- NEW SUPER CHART WIDGET ---
interface AdvancedChartProps {
  symbol: string;
}

export const AdvancedChartWidget: React.FC<AdvancedChartProps> = memo(({ symbol }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: symbol,
      interval: "240", // 4H Default
      timezone: "Asia/Shanghai",
      theme: "dark",
      style: "1", // Candles
      locale: "zh_CN",
      enable_publishing: false,
      hide_side_toolbar: true, // Clean for mobile
      allow_symbol_change: false,
      calendar: false,
      studies: [
        "BB@tv-basicstudies", // Bollinger Bands
        "MASimple@tv-basicstudies" // SMA
      ],
      support_host: "https://www.tradingview.com"
    });
    containerRef.current.appendChild(script);
  }, [symbol]);

  return (
    <div className="w-full h-full rounded-xl overflow-hidden border border-gray-700" ref={containerRef}>
      <div className="tradingview-widget-container h-full w-full">
        <div className="tradingview-widget-container__widget h-full w-full"></div>
      </div>
    </div>
  );
});