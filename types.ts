import React from 'react';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

export interface CryptoHistoryData {
  time: number;
  close: number;
}

export interface NormalizedChartData {
  time: string;
  btc: number;
  eth: number;
  sol: number;
}

export interface VolatilityMetrics {
  current: number; // Current volatility score (0-100)
  status: 'COMPRESSED' | 'NORMAL' | 'VOLATILE' | 'EXTREME';
  change24h: number; // Price change 24h
}

export enum TimeRange {
  H4 = '4H',
  D1 = '1D',
  M1 = '1M'
}

export interface TabOption {
  id: string;
  label: string;
}

// --- NEW TYPES FOR SCANNER ---
export interface TechIndicators {
  symbol: string;
  price: number;
  rsi: number; // 14 period
  ema20: number;
  ema50: number;
  ema200: number;
  bbWidth: number; // (Upper - Lower) / Middle
  trend: 'BULL' | 'BEAR' | 'NEUTRAL';
  deviation: number; // % distance from EMA200
  volumeRatio: number; // Current Vol / Avg Vol
  bodySize: number; // Absolute candle body size
}

export interface ScannerRow extends TechIndicators {
  score: number; // 0-100 Setup Quality
  signal: 'WAIT' | 'ACCUMULATE' | 'PUSH' | 'OVERHEATED' | 'WHALE_WATCH';
}

// --- NEW TYPES FOR PRICING ENGINE ---
export interface PricingModel {
  zScore: number;       // Statistical Deviation
  pricedInPercentage: number; // 0-100%
  phase: 'EARLY_RUMOR' | 'FOMO_RUMOR' | 'PRICED_IN' | 'OVERSOLD';
  fairValue: number;    // Estimated Fair Value (Mean)
  currentPrice: number;
  narrative: string;    // Algo explanation
}

// --- NEW TYPES FOR MARKET REGIME ---
export interface CorrelationData {
  asset: string;
  correlation: number; // -1 to 1
  status: 'COUPLED' | 'DECOUPLED' | 'INVERSE';
}

export interface MarketRegimeModel {
  regime: 'PVP_ROTATION' | 'MACRO_TIDE' | 'DEFENSIVE';
  correlations: CorrelationData[];
  narrative: string;
}

// --- NEW TYPES FOR SUPER CHART ---
export interface SwingAnalysis {
  channelPosition: number; // 0 = Lower Band, 100 = Upper Band
  trend: 'UP' | 'DOWN' | 'SIDEWAYS';
  action: 'SUPPORT_BUY' | 'RESISTANCE_SELL' | 'MID_HOLD';
  channelWidth: number;
}

// --- NEW TYPES FOR CHIP DISTRIBUTION ---
export interface ChipData {
  priceRangeStart: number;
  priceRangeEnd: number;
  volume: number; // Normalized total length percentage
  buyVolume: number; // Normalized buy portion percentage
  sellVolume: number; // Normalized sell portion percentage
  isPoc: boolean; // Point of Control (Max Volume)
  type: 'PROFIT' | 'LOSS' | 'CURRENT'; // Relative to current price
}

export interface ChipProfile {
  levels: ChipData[];
  supportStrength: number; // 0-100
  resistanceStrength: number; // 0-100
  pocPrice: number;
  currentPrice: number;
  totalBuyRatio: number; // 0-100%
  totalSellRatio: number; // 0-100%
}

// --- NEW TYPES FOR FIBONACCI ---
export interface FibLevel {
  level: number; // e.g., 0.618
  price: number;
  label: string; // e.g., "Golden Pocket"
  distancePercent: number; // Distance from current price %
}

export interface FibAnalysis {
  highPrice: number;
  lowPrice: number;
  currentPrice: number;
  trend: 'UP' | 'DOWN'; // UP = Low before High (Retracing down), DOWN = High before Low (Bouncing up)
  levels: FibLevel[];
  activeLevel: FibLevel | null; // The level closest to current price
}

// --- NEW TYPES FOR INSTITUTIONAL DASHBOARD ---
export type TrendStatus = 'BULL' | 'BEAR' | 'NEUTRAL';

export interface KeyLevelAnalysis {
  trends: {
    h1: TrendStatus;
    h4: TrendStatus;
    d1: TrendStatus;
  };
  orderFlow: {
    netDelta: number; // Positive = Buying pressure, Negative = Selling
    divergence: 'NONE' | 'BULL_DIV' | 'BEAR_DIV'; // Price vs CVD divergence
    label: string; // e.g. "Aggressive Buying"
  };
  magnets: {
    pdh: number; // Previous Day High
    pdl: number; // Previous Day Low
    wo: number;  // Weekly Open
    pdhDistance: number; // %
    pdlDistance: number; // %
    woDistance: number; // %
  };
  confluenceScore: number; // 0-100, strength of agreement
}

// --- NEW TYPES FOR SMC (SMART MONEY CONCEPTS) ---
export interface FVG {
  top: number;
  bottom: number;
  type: 'BULLISH' | 'BEARISH'; // Bullish Gap (Green) or Bearish Gap (Red)
  isMitigated: boolean; // If price has filled it
  time: number; // Timestamp of the candle
}

export interface ATRMetrics {
  atrValue: number;
  dayRangePercent: number; // ATR / Price * 100
  dayHighTarget: number; // Current Low + ATR
  dayLowTarget: number;  // Current High - ATR
  exhaustion: number;    // % of ATR used today (0-100+)
}

export interface SMCAnalysis {
  gaps: FVG[]; // Recent unfilled gaps
  atr: ATRMetrics;
  structure: 'BOS_UP' | 'BOS_DOWN' | 'CHOCH' | 'RANGING'; // Break of Structure
}