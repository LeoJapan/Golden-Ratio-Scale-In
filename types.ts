
export interface StockData {
  symbol: string;
  name: string;
  currentPrice: number;
  high: number;
  low: number;
  change: number;
  changePercent: number;
}

export interface FibonacciLevel {
  level: number;
  price: number;
  label: string;
  shares: number;
  cost: number;
  cumulativeShares: number;
  cumulativeCost: number;
  weight: number;
  action: '买入' | '观望' | '卖出';
}

export interface CalculationParams {
  highPrice: number;
  lowPrice: number;
  budget: number;
  currentPrice: number;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}
