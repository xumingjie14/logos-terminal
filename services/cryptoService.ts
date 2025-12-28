import { CryptoHistoryData, NormalizedChartData, TimeRange, VolatilityMetrics, ScannerRow, PricingModel, MarketRegimeModel, CorrelationData, SwingAnalysis, ChipProfile, ChipData, FibAnalysis, FibLevel, KeyLevelAnalysis, TrendStatus, SMCAnalysis, FVG, ATRMetrics } from '../types';

const BASE_URL = 'https://min-api.cryptocompare.com/data/v2';

// --- CACHING & UTILS ---

interface CacheEntry {
  data: any[];
  timestamp: number;
}

const CACHE: { [key: string]: CacheEntry } = {};
const IN_FLIGHT: { [key: string]: Promise<any[]> } = {};
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache

// LocalStorage Helper to persist data across reloads
const getPersistentCache = (key: string): any[] | null => {
  try {
    const item = localStorage.getItem(key);
    if (!item) return null;
    const parsed = JSON.parse(item);
    // Cache valid for 30 minutes in LocalStorage to survive rate limits
    if (Date.now() - parsed.timestamp < 30 * 60 * 1000) {
      return parsed.data;
    }
    return null;
  } catch (e) {
    return null;
  }
};

const setPersistentCache = (key: string, data: any[]) => {
  try {
    localStorage.setItem(key, JSON.stringify({
      data,
      timestamp: Date.now()
    }));
  } catch (e) {
    // Quota exceeded or disabled
  }
};

// Optimized fetcher with 3-Layer Caching (Memory -> LocalStorage -> API)
async function fetchSymbolData(symbol: string, limit: number, endpoint: 'histohour' | 'histoday', aggregate: number = 1): Promise<any[]> {
  const fetchLimit = endpoint === 'histohour' ? 500 : 100;
  const actualLimit = Math.max(limit, fetchLimit);
  
  const cacheKey = `${symbol}_${endpoint}_${aggregate}`; 
  const now = Date.now();

  // 1. Layer 1: Memory Cache
  if (CACHE[cacheKey] && (now - CACHE[cacheKey].timestamp < CACHE_TTL)) {
    const cachedData = CACHE[cacheKey].data;
    if (cachedData.length >= limit) {
      return cachedData.slice(Math.max(0, cachedData.length - limit));
    }
  }

  // 2. Layer 2: LocalStorage (Persistent)
  const persistentData = getPersistentCache(cacheKey);
  if (persistentData && persistentData.length >= limit) {
    // Populate memory cache
    CACHE[cacheKey] = { data: persistentData, timestamp: now };
    return persistentData.slice(Math.max(0, persistentData.length - limit));
  }

  // 3. Layer 3: API Request
  if (IN_FLIGHT[cacheKey]) {
    const data = await IN_FLIGHT[cacheKey];
    return data.slice(Math.max(0, data.length - limit));
  }

  const requestPromise = (async () => {
    try {
      // Stagger requests slightly to reduce rate limit hits
      await new Promise(r => setTimeout(r, Math.random() * 1000)); 
      
      const url = `${BASE_URL}/${endpoint}?fsym=${symbol}&tsym=USDT&limit=${actualLimit}&aggregate=${aggregate}`;
      const response = await fetch(url);
      const json = await response.json();
      
      if (json.Response !== 'Success') {
         throw new Error(json.Message);
      }
      
      return json.Data.Data;
    } catch (error: any) {
       console.warn(`[Data Service] API Failed for ${symbol} (${error.message}).`);
       
       // Fallback: Use stale cache if we have ANY data, even if expired or short
       if (CACHE[cacheKey]) return CACHE[cacheKey].data;
       if (persistentData) return persistentData;

       // STRICT MODE: No Mock Data. Return empty if API fails.
       return [];
    }
  })();

  IN_FLIGHT[cacheKey] = requestPromise;

  try {
    const data = await requestPromise;
    if (data && data.length > 0) {
        CACHE[cacheKey] = { data, timestamp: now };
        setPersistentCache(cacheKey, data);
    }
    delete IN_FLIGHT[cacheKey];
    return data.slice(Math.max(0, data.length - limit));
  } catch (e) {
    delete IN_FLIGHT[cacheKey];
    return [];
  }
}

export const getRaceChartData = async (range: TimeRange): Promise<NormalizedChartData[]> => {
  let limit = 168; 
  let endpoint: 'histohour' | 'histoday' = 'histohour';

  switch (range) {
    case TimeRange.H4: limit = 24; endpoint = 'histohour'; break;
    case TimeRange.D1: limit = 168; endpoint = 'histohour'; break;
    case TimeRange.M1: limit = 30; endpoint = 'histoday'; break;
  }

  const [btc, eth, sol] = await Promise.all([
    fetchSymbolData('BTC', limit, endpoint),
    fetchSymbolData('ETH', limit, endpoint),
    fetchSymbolData('SOL', limit, endpoint),
  ]);

  if (btc.length === 0 || eth.length === 0 || sol.length === 0) {
      return [];
  }

  const normalize = (data: any[]) => {
    if (!data || data.length === 0) return [];
    const start = data[0].close;
    return data.map(d => ((d.close - start) / start) * 100);
  };

  const btcNorm = normalize(btc);
  const ethNorm = normalize(eth);
  const solNorm = normalize(sol);

  const length = Math.min(btcNorm.length, ethNorm.length, solNorm.length);
  const result: NormalizedChartData[] = [];

  for (let i = 0; i < length; i++) {
    result.push({
      time: i.toString(),
      btc: parseFloat(btcNorm[i]?.toFixed(2) || '0'),
      eth: parseFloat(ethNorm[i]?.toFixed(2) || '0'),
      sol: parseFloat(solNorm[i]?.toFixed(2) || '0'),
    });
  }

  return result;
};

export const getVolatilityMetrics = async (symbol: string): Promise<VolatilityMetrics> => {
  try {
    const rawData = await fetchSymbolData(symbol, 24, 'histohour');
    const prices = rawData.map(d => d.close);
    
    if (prices.length < 2) return { current: 0, status: 'NORMAL', change24h: 0 };

    const returns = [];
    for (let i = 1; i < prices.length; i++) {
      returns.push((prices[i] - prices[i-1]) / prices[i-1]);
    }

    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    
    const rawScore = (stdDev / 0.008) * 100;
    const score = Math.min(Math.max(rawScore, 0), 100);

    let status: VolatilityMetrics['status'] = 'NORMAL';
    if (score < 15) status = 'COMPRESSED';
    else if (score > 50) status = 'VOLATILE';
    else if (score > 80) status = 'EXTREME';

    const start = prices[0];
    const end = prices[prices.length - 1];
    const change24h = ((end - start) / start) * 100;

    return {
      current: parseFloat(score.toFixed(1)),
      status,
      change24h: parseFloat(change24h.toFixed(2))
    };

  } catch (error) {
    return { current: 0, status: 'NORMAL', change24h: 0 };
  }
};

// --- TECHNICAL ANALYSIS UTILS ---
const calculateSMA = (data: number[], period: number) => {
  if (data.length < period) return 0;
  const slice = data.slice(data.length - period);
  return slice.reduce((a, b) => a + b, 0) / period;
};

const calculateEMA = (data: number[], period: number) => {
  if (data.length < period) return 0;
  const k = 2 / (period + 1);
  let ema = data[0];
  for (let i = 1; i < data.length; i++) {
    ema = data[i] * k + ema * (1 - k);
  }
  return ema;
};

const calculateRSI = (data: number[], period: number = 14) => {
  if (data.length < period + 1) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = data.length - period; i < data.length; i++) {
    const diff = data[i] - data[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
};

const calculateBBWidth = (data: number[], period: number = 20) => {
  if (data.length < period) return 0;
  const sma = calculateSMA(data, period);
  const slice = data.slice(data.length - period);
  const variance = slice.reduce((a, b) => a + Math.pow(b - sma, 2), 0) / period;
  const stdDev = Math.sqrt(variance);
  return (4 * stdDev) / sma; // (Upper - Lower) / SMA
};

// --- SWING ANALYSIS ---
export const getSwingAnalysis = async (symbol: string): Promise<SwingAnalysis> => {
  // Use aggregate: 4 to match 4H chart timeframe
  // Fetch 50 candles of 4H (approx 8 days of data)
  const rawData = await fetchSymbolData(symbol, 50, 'histohour', 4);
  
  if (rawData.length === 0) {
      // Return neutral/null-like object if no data
      return { channelPosition: 50, trend: 'SIDEWAYS', action: 'MID_HOLD', channelWidth: 0 };
  }
  
  const prices = rawData.map(d => d.close);
  const currentPrice = prices[prices.length - 1];

  // Manual Bollinger Band Calculation (20, 2)
  const period = 20;
  if (prices.length < period) return { channelPosition: 50, trend: 'SIDEWAYS', action: 'MID_HOLD', channelWidth: 0 };

  const sma = calculateSMA(prices, period);
  const slice = prices.slice(prices.length - period);
  const variance = slice.reduce((a, b) => a + Math.pow(b - sma, 2), 0) / period;
  const stdDev = Math.sqrt(variance);
  
  const upper = sma + (2 * stdDev);
  const lower = sma - (2 * stdDev);
  
  // Calculate Position % (0% = Lower Band, 100% = Upper Band)
  let pos = 50;
  if (upper !== lower) {
      pos = ((currentPrice - lower) / (upper - lower)) * 100;
  }
  pos = Math.min(Math.max(pos, 0), 100); // Clamp

  const channelWidth = sma > 0 ? (upper - lower) / sma : 0;
  
  // Trend
  const ema20 = calculateEMA(prices, 20);
  const prevEma20 = calculateEMA(prices.slice(0, prices.length-1), 20);
  let trend: SwingAnalysis['trend'] = 'SIDEWAYS';
  if (ema20 > prevEma20 * 1.001) trend = 'UP';
  else if (ema20 < prevEma20 * 0.999) trend = 'DOWN';

  // Action Logic
  let action: SwingAnalysis['action'] = 'MID_HOLD';
  if (pos < 10 && trend === 'UP') action = 'SUPPORT_BUY';
  else if (pos > 90 && trend === 'DOWN') action = 'RESISTANCE_SELL';
  else if (pos > 95) action = 'RESISTANCE_SELL';
  else if (pos < 5) action = 'SUPPORT_BUY';

  return {
    channelPosition: pos,
    trend,
    action,
    channelWidth
  };
};

export const getScannerData = async (symbols: string[]): Promise<ScannerRow[]> => {
  const results: ScannerRow[] = [];

  for (const sym of symbols) {
    const rawData = await fetchSymbolData(sym, 300, 'histohour');
    
    // Skip if data is not enough (Real data check)
    if (rawData.length < 50) continue; 

    const prices = rawData.map(d => d.close);
    const volumes = rawData.map(d => d.volumeto);
    
    const currentPrice = prices[prices.length - 1];
    const currentVol = volumes[volumes.length - 1];
    const avgVol = volumes.slice(-24).reduce((a, b) => a + b, 0) / 24; 
    
    const rsi = calculateRSI(prices);
    const ema20 = calculateEMA(prices.slice(-30), 20); 
    const ema50 = calculateEMA(prices.slice(-60), 50);
    const ema200 = calculateEMA(prices, 200);
    const bbWidth = calculateBBWidth(prices);

    let trend: ScannerRow['trend'] = 'NEUTRAL';
    if (currentPrice > ema20 && ema20 > ema50) trend = 'BULL';
    else if (currentPrice < ema20 && ema20 < ema50) trend = 'BEAR';

    const deviation = ((currentPrice - ema200) / ema200) * 100;
    const volumeRatio = avgVol > 0 ? currentVol / avgVol : 1;
    
    const open = rawData[rawData.length - 1].open;
    const close = rawData[rawData.length - 1].close;
    const bodySize = open > 0 ? Math.abs((close - open) / open) * 100 : 0;

    let score = 50;
    let signal: ScannerRow['signal'] = 'WAIT';

    if (trend === 'BULL') {
      score += 20;
      if (rsi < 40) score += 20; 
      else if (rsi > 75) score -= 10;
    }

    if (deviation < -15) { 
      score += 15;
      signal = 'ACCUMULATE';
    }

    if (bbWidth < 0.05) { 
        score += 10; 
    }

    if (volumeRatio > 2.0 && bodySize < 0.5) {
        score += 30;
        signal = 'WHALE_WATCH';
    } else if (volumeRatio > 3.0) {
        score += 10;
    }

    if (signal !== 'WHALE_WATCH') {
        if (score > 80) signal = 'PUSH';
        else if (score > 60 && signal !== 'ACCUMULATE') signal = 'WAIT';
        else if (rsi > 80 || deviation > 30) signal = 'OVERHEATED';
    }

    results.push({
      symbol: sym,
      price: currentPrice,
      rsi,
      ema20,
      ema50,
      ema200,
      bbWidth,
      trend,
      deviation,
      score,
      signal,
      volumeRatio,
      bodySize
    });
  }

  return results.sort((a, b) => b.score - a.score);
};

export const getPricingModel = async (symbol: string): Promise<PricingModel> => {
  const rawData = await fetchSymbolData(symbol, 480, 'histohour');
  
  if (rawData.length < 100) {
     // Return safe default for display if data missing
     return { zScore: 0, pricedInPercentage: 50, phase: 'EARLY_RUMOR', fairValue: 0, currentPrice: 0, narrative: '数据不可用 (Data Unavailable)' };
  }
  
  const prices = rawData.map(d => d.close);
  const currentPrice = prices[prices.length - 1];
  const sum = prices.reduce((a, b) => a + b, 0);
  const mean = sum / prices.length;
  const variance = prices.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / prices.length;
  const stdDev = Math.sqrt(variance);
  const zScore = stdDev > 0 ? (currentPrice - mean) / stdDev : 0;

  let pricedInPercentage = 50 + (zScore * 20); 
  pricedInPercentage = Math.min(Math.max(pricedInPercentage, 0), 100);

  let phase: PricingModel['phase'] = 'EARLY_RUMOR';
  let narrative = '';

  if (zScore > 2.0) {
    phase = 'PRICED_IN';
    narrative = '价格已偏离均线 >2σ。共识极度拥挤，利好落地即是利空 (Sell the News)。谨防主力出货。';
  } else if (zScore > 0.5 && zScore <= 2.0) {
    phase = 'FOMO_RUMOR';
    narrative = '价格处于上升通道 (0.5σ ~ 2σ)。市场正在计价预期，FOMO 情绪升温，动能强劲。';
  } else if (zScore >= -1.0 && zScore <= 0.5) {
    phase = 'EARLY_RUMOR';
    narrative = '价格接近公允价值 (Mean)。统计学偏差率低，利好事件尚未被市场完全计价 (Priced-in)。';
  } else {
    phase = 'OVERSOLD';
    narrative = '价格 < -1σ。市场情绪过度悲观，处于超卖区间。存在超预期的反弹空间。';
  }

  return {
    zScore,
    pricedInPercentage,
    phase,
    fairValue: mean,
    currentPrice,
    narrative
  };
};

// --- MARKET REGIME ---
const calculateCorrelation = (x: number[], y: number[]) => {
  const n = Math.min(x.length, y.length);
  if (n < 5) return 0;
  const subX = x.slice(-n);
  const subY = y.slice(-n);

  const sumX = subX.reduce((a, b) => a + b, 0);
  const sumY = subY.reduce((a, b) => a + b, 0);
  const sumXY = subX.reduce((sum, xi, i) => sum + xi * subY[i], 0);
  const sumX2 = subX.reduce((sum, xi) => sum + xi * xi, 0);
  const sumY2 = subY.reduce((sum, yi) => sum + yi * yi, 0);

  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

  return denominator === 0 ? 0 : numerator / denominator;
};

export const getMarketRegime = async (): Promise<MarketRegimeModel> => {
  const limit = 30;
  const [btcData, ethData, solData] = await Promise.all([
    fetchSymbolData('BTC', limit, 'histoday'),
    fetchSymbolData('ETH', limit, 'histoday'),
    fetchSymbolData('SOL', limit, 'histoday'),
  ]);

  if (btcData.length < limit) {
      return { regime: 'DEFENSIVE', correlations: [], narrative: '数据同步中 (Syncing...)' };
  }

  const btcPrices = btcData.map(d => d.close);
  const ethPrices = ethData.map(d => d.close);
  const solPrices = solData.map(d => d.close);

  const ethCorr = calculateCorrelation(btcPrices, ethPrices);
  const solCorr = calculateCorrelation(btcPrices, solPrices);

  const correlations: CorrelationData[] = [
    { asset: 'ETH', correlation: ethCorr, status: ethCorr > 0.8 ? 'COUPLED' : ethCorr < 0.5 ? 'DECOUPLED' : 'COUPLED' },
    { asset: 'SOL', correlation: solCorr, status: solCorr > 0.8 ? 'COUPLED' : solCorr < 0.5 ? 'DECOUPLED' : 'COUPLED' }
  ];

  let regime: MarketRegimeModel['regime'] = 'MACRO_TIDE';
  let narrative = '';

  const avgCorr = (ethCorr + solCorr) / 2;

  if (avgCorr > 0.85) {
    regime = 'MACRO_TIDE';
    narrative = '高度相关。市场受宏观 Beta 驱动。做多龙头(BTC/SOL)，不做对冲。';
  } else if (avgCorr < 0.6) {
    regime = 'PVP_ROTATION';
    narrative = '相关性破裂。BTC 震荡，资金正在溢出至山寨币 (Alpha)。寻找补涨标的。';
  } else {
    regime = 'DEFENSIVE';
    narrative = '相关性中性。市场方向不明，建议收缩战线，减少低质量山寨持仓。';
  }

  return {
    regime,
    correlations,
    narrative
  };
};

// --- CHIP DISTRIBUTION (VOLUME PROFILE) ---
export const getChipProfile = async (symbol: string, lookbackDays: number = 50): Promise<ChipProfile> => {
  // Convert days to 4H candle count (6 candles per day)
  const limit = lookbackDays * 6;
  const rawData = await fetchSymbolData(symbol, limit, 'histohour', 4);
  
  if (rawData.length < 20) {
      return { levels: [], supportStrength: 0, resistanceStrength: 0, pocPrice: 0, currentPrice: 0, totalBuyRatio: 50, totalSellRatio: 50 };
  }

  const currentPrice = rawData[rawData.length - 1].close;
  
  // 2. Determine High/Low range for the profile
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  rawData.forEach(d => {
    if (d.low < minPrice) { minPrice = d.low; }
    if (d.high > maxPrice) { maxPrice = d.high; }
  });

  // 3. Create Buckets (e.g., 24 levels)
  const bucketCount = 24;
  const range = maxPrice - minPrice;
  const step = range / bucketCount;
  
  // Initialize buckets with buy/sell split
  const buckets = new Array(bucketCount).fill(0).map(() => ({ total: 0, buy: 0, sell: 0 }));

  let overallVolume = 0;
  let overallBuy = 0;

  // 4. Distribute Volume into Buckets with Polarity Split
  rawData.forEach(d => {
      const bucketIndex = Math.min(Math.floor((d.close - minPrice) / step), bucketCount - 1);
      const vol = d.volumeto;
      
      buckets[bucketIndex].total += vol;
      overallVolume += vol;

      // Approximate Buy vs Sell volume based on candle color
      if (d.close >= d.open) {
          buckets[bucketIndex].buy += vol;
          overallBuy += vol;
      } else {
          buckets[bucketIndex].sell += vol;
      }
  });

  // 5. Find POC and Max Volume for normalization
  let maxVolume = 0;
  let pocIndex = 0;
  buckets.forEach((b, i) => {
      if (b.total > maxVolume) {
          maxVolume = b.total;
          pocIndex = i;
      }
  });

  // 6. Build Result Data
  const levels: ChipData[] = buckets.map((b, i) => {
      const priceStart = minPrice + (i * step);
      const priceEnd = priceStart + step;
      const midPrice = (priceStart + priceEnd) / 2;
      
      let type: ChipData['type'] = 'CURRENT';
      if (midPrice < currentPrice * 0.995) type = 'PROFIT'; 
      else if (midPrice > currentPrice * 1.005) type = 'LOSS'; 
      else type = 'CURRENT';

      return {
          priceRangeStart: priceStart,
          priceRangeEnd: priceEnd,
          volume: (b.total / maxVolume) * 100, // Normalize total width
          buyVolume: b.total > 0 ? (b.buy / b.total) * 100 : 0, // % of this bar that is buy
          sellVolume: b.total > 0 ? (b.sell / b.total) * 100 : 0, // % of this bar that is sell
          isPoc: i === pocIndex,
          type
      };
  });

  // 7. Calculate Strengths (Support/Resistance)
  let volBelow = 0;
  let volAbove = 0;
  const currentBucketIdx = Math.min(Math.floor((currentPrice - minPrice) / step), bucketCount - 1);
  
  buckets.forEach((b, i) => {
      if (i < currentBucketIdx) volBelow += b.total;
      if (i > currentBucketIdx) volAbove += b.total;
  });

  const supportStrength = overallVolume > 0 ? (volBelow / overallVolume) * 100 : 0;
  const resistanceStrength = overallVolume > 0 ? (volAbove / overallVolume) * 100 : 0;
  
  const totalBuyRatio = overallVolume > 0 ? (overallBuy / overallVolume) * 100 : 50;

  return {
      levels: levels, 
      supportStrength,
      resistanceStrength,
      pocPrice: minPrice + (pocIndex * step) + (step / 2),
      currentPrice,
      totalBuyRatio,
      totalSellRatio: 100 - totalBuyRatio
  };
};

// --- FIBONACCI ANALYSIS ---
export const getFibAnalysis = async (symbol: string, lookbackDays: number = 50): Promise<FibAnalysis> => {
  // Convert days to 4H candle count (6 candles per day)
  const limit = lookbackDays * 6;
  const rawData = await fetchSymbolData(symbol, limit, 'histohour', 4);
  
  if (rawData.length < 20) {
     return { highPrice: 0, lowPrice: 0, currentPrice: 0, trend: 'UP', levels: [], activeLevel: null };
  }

  const currentPrice = rawData[rawData.length - 1].close;

  // Find Min and Max in the range
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  let minIdx = -1;
  let maxIdx = -1;

  rawData.forEach((d, i) => {
    if (d.low < minPrice) { minPrice = d.low; minIdx = i; }
    if (d.high > maxPrice) { maxPrice = d.high; maxIdx = i; }
  });

  const isUptrend = minIdx < maxIdx;
  const trend = isUptrend ? 'UP' : 'DOWN';

  const range = maxPrice - minPrice;
  const fibRatios = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  
  const levels: FibLevel[] = fibRatios.map(ratio => {
     let price = 0;
     let label = '';
     
     if (isUptrend) {
        price = maxPrice - (range * ratio);
        if (ratio === 0) label = "阶段顶 (High)";
        else if (ratio === 1) label = "阶段底 (Low)";
        else if (ratio === 0.618) label = "黄金口袋 (Golden)";
        else label = `Fib ${ratio}`;
     } else {
        price = minPrice + (range * ratio);
        if (ratio === 0) label = "阶段底 (Low)";
        else if (ratio === 1) label = "阶段顶 (High)";
        else if (ratio === 0.618) label = "黄金口袋 (Golden)";
        else label = `Fib ${ratio}`;
     }

     return {
       level: ratio,
       price,
       label,
       distancePercent: Math.abs((currentPrice - price) / price) * 100
     };
  });

  // Find Active Level
  let activeLevel = levels[0];
  let minDist = Infinity;
  levels.forEach(l => {
     if (l.distancePercent < minDist) {
        minDist = l.distancePercent;
        activeLevel = l;
     }
  });

  return {
    highPrice: maxPrice,
    lowPrice: minPrice,
    currentPrice,
    trend,
    levels: levels.sort((a, b) => b.price - a.price), // Sort desc for display
    activeLevel
  };
};

// --- INSTITUTIONAL KEY LEVELS & MTF TREND ---
export const getKeyLevelAnalysis = async (symbol: string): Promise<KeyLevelAnalysis> => {
  // We need 1H, 4H, and Daily data.
  const [data1h, data4h, dataDaily] = await Promise.all([
     fetchSymbolData(symbol, 48, 'histohour'), // Last 48 hours for 1H trend
     fetchSymbolData(symbol, 50, 'histohour', 4), // Last 50 4H candles
     fetchSymbolData(symbol, 30, 'histoday') // Last 30 Daily candles
  ]);

  // STRICT CHECK: If any critical data missing, return empty struct
  if (data1h.length < 20 || data4h.length < 20 || dataDaily.length < 7) {
     return {
         trends: { h1: 'NEUTRAL', h4: 'NEUTRAL', d1: 'NEUTRAL' },
         magnets: { pdh: 0, pdl: 0, wo: 0, pdhDistance: 0, pdlDistance: 0, woDistance: 0 },
         confluenceScore: 50,
         orderFlow: { netDelta: 0, divergence: 'NONE', label: 'Data Unavailable' }
     };
  }

  const currentPrice = data1h[data1h.length - 1].close;

  // 1. Calculate Trends using EMA 20
  const getTrend = (prices: number[]): TrendStatus => {
      const ema20 = calculateEMA(prices, 20);
      const price = prices[prices.length - 1];
      if (price > ema20 * 1.001) return 'BULL';
      if (price < ema20 * 0.999) return 'BEAR';
      return 'NEUTRAL';
  };

  const trend1h = getTrend(data1h.map(d => d.close));
  const trend4h = getTrend(data4h.map(d => d.close));
  const trendD1 = getTrend(dataDaily.map(d => d.close));

  // 2. Calculate Magnets (PDH, PDL, WO)
  const yesterday = dataDaily[dataDaily.length - 2];
  const pdh = yesterday.high;
  const pdl = yesterday.low;

  // Weekly Open
  let wo = 0;
  for (let i = dataDaily.length - 1; i >= 0; i--) {
     const date = new Date(dataDaily[i].time * 1000);
     if (date.getDay() === 1) { // Monday
         wo = dataDaily[i].open;
         break;
     }
  }
  if (wo === 0) wo = dataDaily[dataDaily.length - 7].open; // Fallback

  const getDist = (target: number) => ((currentPrice - target) / target) * 100;

  // 3. CVD / Order Flow Simulation
  let netDelta = 0;
  let cumDelta = [];
  
  const recentData = data1h.slice(-12);
  recentData.forEach(d => {
      const range = d.high - d.low;
      if (range === 0) return;
      
      const body = d.close - d.open;
      const pressure = (body / range) * d.volumeto; // Approximate signed volume
      netDelta += pressure;
      cumDelta.push(netDelta);
  });

  const startPrice = recentData[0].close;
  const endPrice = recentData[recentData.length-1].close;
  const priceChange = endPrice - startPrice;
  
  let divergence: KeyLevelAnalysis['orderFlow']['divergence'] = 'NONE';
  let label = '中性资金流';

  if (priceChange > 0 && netDelta < 0) {
      divergence = 'BEAR_DIV'; 
      label = '⚠️ CVD 顶背离';
  } else if (priceChange < 0 && netDelta > 0) {
      divergence = 'BULL_DIV'; 
      label = '💎 CVD 底背离';
  } else if (netDelta > 0 && priceChange > 0) {
      label = '主动买入增强';
  } else if (netDelta < 0 && priceChange < 0) {
      label = '主动抛压增强';
  }

  // 4. Confluence Score
  let score = 50;
  if (trend1h === 'BULL') score += 10; else if (trend1h === 'BEAR') score -= 10;
  if (trend4h === 'BULL') score += 15; else if (trend4h === 'BEAR') score -= 15;
  if (trendD1 === 'BULL') score += 25; else if (trendD1 === 'BEAR') score -= 25;
  
  if (netDelta > 0) score += 10; else score -= 10;
  if (divergence === 'BULL_DIV') score += 20; 
  if (divergence === 'BEAR_DIV') score -= 20;

  return {
    trends: { h1: trend1h, h4: trend4h, d1: trendD1 },
    orderFlow: {
        netDelta,
        divergence,
        label
    },
    magnets: {
        pdh,
        pdl,
        wo,
        pdhDistance: getDist(pdh),
        pdlDistance: getDist(pdl),
        woDistance: getDist(wo)
    },
    confluenceScore: Math.min(Math.max(score, 0), 100)
  };
};

// --- SMC (SMART MONEY CONCEPTS) ---
export const getSMCAnalysis = async (symbol: string): Promise<SMCAnalysis> => {
  const rawData = await fetchSymbolData(symbol, 100, 'histohour', 4);

  if (rawData.length < 50) {
     return { 
         gaps: [], 
         atr: { atrValue: 0, dayRangePercent: 0, dayHighTarget: 0, dayLowTarget: 0, exhaustion: 0 },
         structure: 'RANGING'
     };
  }

  const prices = rawData.map(d => d.close);
  const currentPrice = prices[prices.length - 1];
  const currentLow = rawData[rawData.length - 1].low;
  const currentHigh = rawData[rawData.length - 1].high;

  // 1. ATR Calculation (14 period)
  let trSum = 0;
  const period = 14;
  for (let i = rawData.length - period; i < rawData.length; i++) {
     const d = rawData[i];
     const prev = rawData[i-1];
     const hl = d.high - d.low;
     const hpc = Math.abs(d.high - prev.close);
     const lpc = Math.abs(d.low - prev.close);
     trSum += Math.max(hl, hpc, lpc);
  }
  const atrValue = trSum / period;
  
  const dayRangePercent = (atrValue / currentPrice) * 100;
  const dayHighTarget = currentLow + (atrValue * 1.5);
  const dayLowTarget = currentHigh - (atrValue * 1.5);
  const currentRange = currentHigh - currentLow;
  const exhaustion = (currentRange / (atrValue * 2)) * 100; 

  // 2. FVG (Fair Value Gap) Detection
  const gaps: FVG[] = [];
  
  for (let i = rawData.length - 2; i > rawData.length - 30; i--) {
     const curr = rawData[i];
     const prev2 = rawData[i-2]; // The candle 2 bars ago
     
     // Bullish FVG
     if (prev2.high < curr.low) {
         let mitigated = false;
         for (let k = i + 1; k < rawData.length; k++) {
             if (rawData[k].low < prev2.high) { 
                 mitigated = true;
                 break;
             }
         }
         if (!mitigated) {
             gaps.push({ top: curr.low, bottom: prev2.high, type: 'BULLISH', isMitigated: false, time: curr.time });
         }
     }
     
     // Bearish FVG
     if (prev2.low > curr.high) {
         let mitigated = false;
         for (let k = i + 1; k < rawData.length; k++) {
             if (rawData[k].high > prev2.low) { 
                 mitigated = true;
                 break;
             }
         }
         if (!mitigated) {
             gaps.push({ top: prev2.low, bottom: curr.high, type: 'BEARISH', isMitigated: false, time: curr.time });
         }
     }
  }

  // 3. Structure Break
  let structure: SMCAnalysis['structure'] = 'RANGING';
  const recentHigh = Math.max(...rawData.slice(-10).map(d => d.high));
  const recentLow = Math.min(...rawData.slice(-10).map(d => d.low));
  
  if (currentPrice > recentHigh) structure = 'BOS_UP';
  else if (currentPrice < recentLow) structure = 'BOS_DOWN';

  return {
     gaps: gaps.slice(0, 3), 
     atr: { atrValue, dayRangePercent, dayHighTarget, dayLowTarget, exhaustion },
     structure
  };
};