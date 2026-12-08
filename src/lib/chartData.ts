export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type HistoryRow = [number, number, number, number, number, number];

export interface LiveTrade {
  mint?: string;
  signature?: string;
  timestamp: number;
  price: number;
  quote_amount: number;
}

export function aggregateHistory(rows: HistoryRow[]): Candle[] {
  const byMinute = new Map<number, Candle>();

  for (const [timestampMs, open, high, low, close, volume] of rows) {
    const time = Math.floor(timestampMs / 60_000) * 60;
    const current = byMinute.get(time);
    if (!current) {
      byMinute.set(time, { time, open, high, low, close, volume });
      continue;
    }

    current.high = Math.max(current.high, high);
    current.low = Math.min(current.low, low);
    current.close = close;
    current.volume += volume;
  }

  return Array.from(byMinute.values()).sort((a, b) => a.time - b.time);
}

export function addTrade(candles: Candle[], trade: LiveTrade): Candle[] {
  if (
    !Number.isFinite(trade.timestamp) ||
    !Number.isFinite(trade.price) ||
    trade.price <= 0 ||
    !Number.isFinite(trade.quote_amount) ||
    trade.quote_amount < 0
  ) {
    return candles;
  }

  const time = Math.floor(trade.timestamp / 60) * 60;
  const next = [...candles];
  const existingIndex = next.findIndex((candle) => candle.time === time);
  if (existingIndex >= 0) {
    const existing = next[existingIndex];
    next[existingIndex] = {
      ...existing,
      high: Math.max(existing.high, trade.price),
      low: Math.min(existing.low, trade.price),
      close: trade.price,
      volume: existing.volume + trade.quote_amount,
    };
  } else {
    next.push({
      time,
      open: trade.price,
      high: trade.price,
      low: trade.price,
      close: trade.price,
      volume: trade.quote_amount,
    });
    next.sort((a, b) => a.time - b.time);
  }

  return next.slice(-120);
}
