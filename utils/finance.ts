
import { FibonacciLevel, CalculationParams } from '../types';

/**
 * 黄金分割加仓法配置
 * 权重分配逻辑：在 61.8% 黄金回撤位分配最高权重
 */
const SCALE_IN_CONFIG = [
  { val: 0.236, label: '弱支撑', weight: 0.10 },
  { val: 0.382, label: '强支撑', weight: 0.15 },
  { val: 0.500, label: '中轴线', weight: 0.20 },
  { val: 0.618, label: '黄金回撤', weight: 0.35 },
  { val: 0.786, label: '深度调整', weight: 0.20 }
];

export const calculateFibonacciLevels = (params: CalculationParams): FibonacciLevel[] => {
  const { highPrice, lowPrice, budget } = params;
  const diff = highPrice - lowPrice;

  if (highPrice <= lowPrice || budget <= 0) return [];

  let runningShares = 0;
  let runningCost = 0;
  let carryOverBudget = 0; // 递延预算（上一档没花完的钱）

  return SCALE_IN_CONFIG.map((item, index) => {
    const targetPrice = highPrice - (diff * item.val);
    
    // 当前档位的基础预算 = (总预算 * 权重) + 上一档剩下的钱
    // 如果是最后一档，直接使用所有剩余预算
    const isLast = index === SCALE_IN_CONFIG.length - 1;
    const currentLevelBudget = isLast 
      ? (budget - runningCost) 
      : (budget * item.weight) + carryOverBudget;
    
    // 计算该档位可买入的手数（向下取整）
    const hands = Math.floor(currentLevelBudget / (targetPrice * 100));
    const shares = hands * 100;
    const cost = shares * targetPrice;

    // 更新跑动数据
    runningShares += shares;
    runningCost += cost;
    
    // 更新递延预算：本档分配的钱 - 实际花的钱
    if (!isLast) {
      carryOverBudget = currentLevelBudget - cost;
    }

    return {
      level: item.val,
      price: Number(targetPrice.toFixed(2)),
      label: item.label,
      shares: shares,
      cost: Number(cost.toFixed(2)),
      cumulativeShares: runningShares,
      cumulativeCost: Number(runningCost.toFixed(2)),
      weight: item.weight,
      action: '买入'
    };
  });
};

export const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(val);
};

export const formatPercent = (val: number) => {
  return `${(val * 100).toFixed(2)}%`;
};
