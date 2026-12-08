import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  addTrade,
  aggregateHistory,
  type Candle,
  type HistoryRow,
  type LiveTrade,
} from '../lib/chartData';

type FeedAck =
  | { ok: true; data?: HistoryRow[]; pool?: string }
  | { ok: false; error?: string; message?: string };

function formatPrice(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '—';
  return value < 0.0001 ? value.toExponential(3) : Number(value.toPrecision(6)).toString();
}

export function TokenChart({ mint }: { mint: string }) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [feedState, setFeedState] = useState<'connecting' | 'live' | 'error'>('connecting');
  const [feedError, setFeedError] = useState<string | null>(null);

  useEffect(() => {
    let historyRequested = false;
    let historyLoaded = false;
    let activePool: string | null = null;
    const tradesDuringHistoryLoad: LiveTrade[] = [];
    const seenTrades = new Set<string>();
    const socket = io('https://sol.shrine.trade', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      timeout: 8_000,
    });

    socket.on('connect', () => {
      setFeedState('connecting');
      setFeedError(null);
      socket.emit('subscribe_trades', { mint }, (ack: FeedAck) => {
        if (!ack?.ok) {
          setFeedState('error');
          setFeedError(ack?.message || 'Live market data is not available for this token.');
          return;
        }
        activePool = ack.pool || null;
        setFeedState('live');
      });

      if (!historyRequested) {
        historyRequested = true;
        socket.emit(
          'ohlcv_history',
          { mint, limit: 500 },
          (ack: FeedAck) => {
            if (!ack?.ok) {
              setFeedError(ack?.message || 'Historical candles are temporarily unavailable.');
              return;
            }
            const seeded = aggregateHistory(ack.data || []);
            setCandles(
              tradesDuringHistoryLoad.reduce(
                (current, trade) => addTrade(current, trade),
                seeded,
              ),
            );
            historyLoaded = true;
          },
        );
      }
    });

    socket.on('trade', (trade: LiveTrade) => {
      if (trade.mint && trade.mint !== mint) return;
      if (trade.signature && seenTrades.has(trade.signature)) return;
      if (trade.signature) {
        seenTrades.add(trade.signature);
        if (seenTrades.size > 1_000) {
          const oldest = seenTrades.values().next().value;
          if (oldest) seenTrades.delete(oldest);
        }
      }
      if (!historyLoaded) tradesDuringHistoryLoad.push(trade);

      setCandles((current) => addTrade(current, trade));
      setFeedState('live');
      setFeedError(null);
    });

    socket.on('subscription_error', (error: { message?: string }) => {
      setFeedState('error');
      setFeedError(error.message || 'Live market data could not be loaded.');
    });

    socket.on('connect_error', () => {
      setFeedState('error');
      setFeedError('Could not connect to the live market data feed.');
    });

    return () => {
      if (activePool) socket.emit('unsubscribe_trades', { pool: activePool });
      socket.disconnect();
    };
  }, [mint]);

  const visibleCandles = useMemo(() => candles.slice(-60), [candles]);
  const price = visibleCandles.at(-1)?.close;
  const chart = useMemo(() => {
    if (visibleCandles.length === 0) return null;

    const width = 720;
    const height = 220;
    const padding = { top: 12, right: 12, bottom: 12, left: 12 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;
    const min = Math.min(...visibleCandles.map((candle) => candle.low));
    const max = Math.max(...visibleCandles.map((candle) => candle.high));
    const spread = max - min || max * 0.02 || 1;
    const candleSlot = plotWidth / visibleCandles.length;
    const bodyWidth = Math.max(2, Math.min(9, candleSlot * 0.62));
    const y = (value: number) => padding.top + ((max - value) / spread) * plotHeight;

    return {
      width,
      height,
      bars: visibleCandles.map((candle, index) => {
        const x = padding.left + index * candleSlot + candleSlot / 2;
        const top = y(Math.max(candle.open, candle.close));
        const bottom = y(Math.min(candle.open, candle.close));
        return {
          time: candle.time,
          x,
          wickTop: y(candle.high),
          wickBottom: y(candle.low),
          bodyTop: top,
          bodyHeight: Math.max(1.5, bottom - top),
          width: bodyWidth,
          isUp: candle.close >= candle.open,
        };
      }),
      gridY: [0, 1, 2, 3].map(
        (step) => padding.top + (plotHeight * step) / 3,
      ),
    };
  }, [visibleCandles]);

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-black/10 bg-[#F5F4F0]">
      <div className="flex items-center justify-between gap-3 border-b border-black/10 px-3.5 py-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase text-[var(--muted)]">
          <span
            className={`h-2 w-2 rounded-full ${
              feedState === 'live' ? 'bg-emerald-600' : feedState === 'error' ? 'bg-rose-600' : 'bg-amber-500 animate-pulse'
            }`}
          />
          {feedState === 'live' ? 'Live · 1m candles' : feedState === 'error' ? 'Feed unavailable' : 'Connecting'}
        </div>
        <div className="font-mono text-xs font-semibold text-[var(--ink)]">
          {price ? `${formatPrice(price)} quote` : '—'}
        </div>
      </div>

      {chart ? (
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Live one-minute token price candles"
          className="block h-56 w-full"
        >
          {chart.gridY.map((lineY) => (
            <line
              key={lineY}
              x1="0"
              x2={chart.width}
              y1={lineY}
              y2={lineY}
              stroke="rgba(17,18,20,0.08)"
              strokeDasharray="3 5"
            />
          ))}
          {chart.bars.map((bar) => (
            <g key={bar.time} fill={bar.isUp ? '#14804A' : '#C2413A'}>
              <line
                x1={bar.x}
                x2={bar.x}
                y1={bar.wickTop}
                y2={bar.wickBottom}
                stroke={bar.isUp ? '#14804A' : '#C2413A'}
                strokeWidth="1.5"
              />
              <rect
                x={bar.x - bar.width / 2}
                y={bar.bodyTop}
                width={bar.width}
                height={bar.bodyHeight}
                rx="1"
              />
            </g>
          ))}
        </svg>
      ) : (
        <div className="flex h-56 items-center justify-center px-6 text-center font-mono text-xs text-[var(--muted)]">
          {feedError || (feedState === 'error'
            ? 'No market data is available for this token yet.'
            : 'Waiting for market data…')}
        </div>
      )}
      {feedError && chart && (
        <p role="status" className="border-t border-black/10 px-3.5 py-2 font-mono text-[10px] text-amber-900">
          {feedError}
        </p>
      )}
    </div>
  );
}
