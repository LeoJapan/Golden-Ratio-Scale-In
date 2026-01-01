
import React, { useState, useEffect, useCallback } from 'react';
import { getStockInfo, analyzeLevels } from './services/geminiService';
import { calculateFibonacciLevels, formatCurrency } from './utils/finance';
import { FibonacciLevel, CalculationParams, GroundingChunk } from './types';
import FibonacciChart from './components/FibonacciChart';

const App: React.FC = () => {
  const [params, setParams] = useState<CalculationParams>({
    highPrice: 0,
    lowPrice: 0,
    budget: 20000,
    currentPrice: 0
  });
  const [symbol, setSymbol] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [aiReport, setAiReport] = useState('');
  const [sources, setSources] = useState<GroundingChunk[]>([]);
  const [levels, setLevels] = useState<FibonacciLevel[]>([]);
  const [stockRawData, setStockRawData] = useState('');

  const updateLevels = useCallback(() => {
    if (params.highPrice > 0 && params.lowPrice > 0) {
      const newLevels = calculateFibonacciLevels(params);
      setLevels(newLevels);
    } else {
      setLevels([]);
    }
  }, [params]);

  useEffect(() => {
    updateLevels();
  }, [updateLevels]);

  const extractPrice = (text: string, label: string): number | null => {
    // 兼容多种符号：【】 [] : ： =
    const regex = new RegExp(`[【\\[]?${label}[】\\]]?[\\s:：=¥]*([\\d.]+)`, 'i');
    const match = text.match(regex);
    if (match && match[1]) {
      const val = parseFloat(match[1]);
      return isNaN(val) ? null : val;
    }
    return null;
  };

  const handleSearch = async () => {
    if (!symbol) return;
    setSearchLoading(true);
    setStockRawData('');
    setAiReport('');
    
    try {
      const result = await getStockInfo(symbol);
      setStockRawData(result.data);
      setSources(result.sources);

      const current = extractPrice(result.data, '最新价') || extractPrice(result.data, '当前价');
      const high30 = extractPrice(result.data, '30日最高');
      const low30 = extractPrice(result.data, '30日最低');

      // 关键修复：确保所有抓取到的价格同步更新到 state
      if (current !== null || high30 !== null || low30 !== null) {
        setParams(prev => ({
          ...prev,
          currentPrice: current ?? prev.currentPrice,
          highPrice: high30 ?? prev.highPrice,
          lowPrice: low30 ?? prev.lowPrice,
        }));
      }
    } catch (err) {
      console.error("Sync failed:", err);
    } finally {
      setSearchLoading(false);
    }
  };

  const generateAiStrategy = async () => {
    if (levels.length === 0) return;
    setSearchLoading(true);
    const report = await analyzeLevels(symbol || "该股", params.currentPrice, levels);
    setAiReport(report);
    setSearchLoading(false);
  };

  const totalPlannedCost = levels.length > 0 ? levels[levels.length - 1].cumulativeCost : 0;
  const idleBudget = params.budget - totalPlannedCost;

  return (
    <div className="min-h-screen pb-20 bg-slate-950 text-slate-100 selection:bg-red-500/30">
      {/* Header */}
      <header className="sticky top-0 z-50 glass px-6 py-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-red-600 to-rose-700 rounded-xl flex items-center justify-center shadow-lg shadow-red-900/40">
            <i className="fa-solid fa-chart-pie text-white text-lg"></i>
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight">金分仓 <span className="text-red-500">Xueqiu Max</span></h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Dynamic Capital Allocation v1.4</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
           <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="text-xs text-slate-500 hover:text-red-500 transition-colors">API Billing</a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column */}
        <section className="lg:col-span-4 space-y-6">
          <div className="glass p-6 rounded-3xl space-y-4 border-l-4 border-red-600 shadow-2xl">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <i className="fa-solid fa-magnifying-glass-chart text-red-500"></i> 雪球实时同步
            </h2>
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="名称/代码 (如: 东方财富)" 
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-600 outline-none transition-all"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <button 
                onClick={handleSearch}
                disabled={searchLoading}
                className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-6 py-3 rounded-xl text-sm font-bold shadow-lg shadow-red-900/20 active:scale-95 transition-all"
              >
                {searchLoading ? <i className="fa-solid fa-sync fa-spin"></i> : "同步行情"}
              </button>
            </div>
            {stockRawData && (
              <div className="bg-slate-950/50 p-4 rounded-xl border border-red-900/20 text-[11px] font-mono text-slate-400 leading-relaxed max-h-48 overflow-y-auto">
                <div className="text-red-500 font-bold mb-1 border-b border-red-900/40 pb-1 flex justify-between items-center">
                   <span>雪球解析引擎</span>
                   <i className="fa-solid fa-robot"></i>
                </div>
                {stockRawData}
              </div>
            )}
          </div>

          <div className="glass p-6 rounded-3xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <i className="fa-solid fa-sliders text-red-500"></i> 参数复核
            </h2>
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] text-slate-500 uppercase font-extrabold tracking-wider">30日最高 (压)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-600">¥</span>
                    <input 
                      type="number" 
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-2.5 text-sm text-slate-100 font-bold font-mono outline-none focus:border-red-500" 
                      value={params.highPrice || ''} 
                      onChange={(e) => setParams(prev => ({ ...prev, highPrice: Number(e.target.value) }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] text-slate-500 uppercase font-extrabold tracking-wider">30日最低 (支)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-600">¥</span>
                    <input 
                      type="number" 
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-2.5 text-sm text-slate-100 font-bold font-mono outline-none focus:border-red-500" 
                      value={params.lowPrice || ''} 
                      onChange={(e) => setParams(prev => ({ ...prev, lowPrice: Number(e.target.value) }))}
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] text-red-500 uppercase font-extrabold tracking-wider">当前实时现价</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-red-600/50">¥</span>
                  <input 
                    type="number" 
                    className="w-full bg-slate-900 border border-red-900/30 rounded-xl pl-8 pr-3 py-2.5 text-lg text-red-500 font-black font-mono outline-none focus:border-red-500" 
                    value={params.currentPrice || ''} 
                    onChange={(e) => setParams(prev => ({ ...prev, currentPrice: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="space-y-2 pt-4 border-t border-slate-800">
                <label className="text-[10px] text-slate-400 uppercase font-extrabold flex justify-between tracking-wider">
                  <span>总投资预算 (CNY)</span>
                  <span className="text-red-500">手动调节</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-red-500 font-bold">¥</span>
                  <input 
                    type="number" 
                    className="w-full bg-slate-950 border-2 border-slate-800 focus:border-red-600 rounded-2xl pl-10 pr-4 py-3 text-2xl font-black text-white outline-none transition-all shadow-inner"
                    value={params.budget}
                    onChange={(e) => setParams(prev => ({ ...prev, budget: Number(e.target.value) }))}
                  />
                </div>
              </div>
            </div>
          </div>

          <button 
            onClick={generateAiStrategy}
            disabled={searchLoading || params.highPrice === 0}
            className="w-full h-16 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 text-white font-black rounded-2xl shadow-2xl shadow-red-900/20 flex items-center justify-center gap-3 transition-all transform active:scale-95 disabled:opacity-30 disabled:grayscale"
          >
            {searchLoading ? <i className="fa-solid fa-circle-notch fa-spin text-xl"></i> : <i className="fa-solid fa-wand-magic-sparkles text-xl"></i>}
            生成阶梯加仓计划
          </button>
        </section>

        {/* Right column */}
        <section className="lg:col-span-8 space-y-6">
          <div className="glass p-8 rounded-3xl relative min-h-[400px] shadow-2xl">
            {params.highPrice === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-700 space-y-4">
                <i className="fa-solid fa-chart-line text-8xl opacity-10"></i>
                <p className="font-bold text-slate-500">请先同步行情数据以开启计算</p>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center border-b border-slate-800 pb-6 mb-6">
                  <h2 className="text-xl font-black flex items-center gap-3">
                    <i className="fa-solid fa-chart-area text-red-500"></i> 
                    价格阶梯分布图 <span className="text-xs font-normal text-slate-500 uppercase tracking-widest">{symbol}</span>
                  </h2>
                </div>
                <FibonacciChart levels={levels} currentPrice={params.currentPrice} />
              </>
            )}
          </div>

          {aiReport && (
            <div className="bg-red-600/5 border border-red-500/20 p-6 rounded-3xl relative animate-in fade-in slide-in-from-bottom-4 duration-700 shadow-lg">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-red-600 rounded-l-3xl"></div>
              <h3 className="text-red-500 font-black text-sm mb-3 flex items-center gap-2 uppercase tracking-widest">
                <i className="fa-solid fa-robot"></i> AI 智能策略解读
              </h3>
              <p className="text-sm text-slate-200 leading-relaxed font-medium italic">
                "{aiReport}"
              </p>
            </div>
          )}

          {levels.length > 0 && (
            <div className="glass rounded-3xl overflow-hidden shadow-2xl border border-slate-800/50">
              <div className="p-6 border-b border-slate-800 flex flex-wrap gap-4 justify-between items-center bg-slate-900/30">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <i className="fa-solid fa-table-list text-red-500"></i> 加仓计划明细表 (已优化资金利用率)
                </h2>
                <div className="flex gap-3">
                  <div className="bg-slate-950 px-4 py-2 rounded-xl border border-slate-800 flex flex-col items-center">
                    <span className="text-[8px] text-slate-500 font-bold uppercase">实际计划投入</span>
                    <span className="text-sm font-black text-green-400">{formatCurrency(totalPlannedCost)}</span>
                  </div>
                  <div className="bg-slate-950 px-4 py-2 rounded-xl border border-slate-800 flex flex-col items-center">
                    <span className="text-[8px] text-slate-500 font-bold uppercase">预留闲置资金</span>
                    <span className="text-sm font-black text-slate-400">{formatCurrency(idleBudget)}</span>
                  </div>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-950 text-[10px] text-slate-500 uppercase tracking-widest font-extrabold border-b border-slate-800">
                      <th className="px-6 py-5">回撤位</th>
                      <th className="px-6 py-5">买入价格</th>
                      <th className="px-6 py-5">本档买入</th>
                      <th className="px-6 py-5">本档占用</th>
                      <th className="px-6 py-5">累计手数</th>
                      <th className="px-6 py-5">累计投入</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {levels.map((level, index) => {
                      const isNear = Math.abs(level.price - params.currentPrice) < (params.highPrice - params.lowPrice) * 0.02;
                      return (
                        <tr key={index} className={`transition-colors duration-300 ${isNear ? 'bg-red-600/10' : 'hover:bg-slate-900/50'}`}>
                          <td className="px-6 py-4 font-mono text-xs text-slate-500">{(level.level * 100).toFixed(1)}%</td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-black text-slate-100 text-base">¥{level.price.toFixed(2)}</span>
                              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter">{level.label}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-red-500 font-black text-lg">{level.shares / 100}</span>
                            <span className="text-[10px] text-slate-600 ml-1 font-bold">手</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-slate-400 text-xs font-mono">{formatCurrency(level.cost)}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-slate-200 font-bold text-sm">{level.cumulativeShares / 100}</span>
                            <span className="text-[10px] text-slate-600 ml-1">手</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-slate-100 font-mono text-sm">{formatCurrency(level.cumulativeCost)}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-950 font-black border-t-2 border-slate-800">
                      <td colSpan={4} className="px-6 py-5 text-right text-slate-500 uppercase text-[10px] tracking-widest">
                        全线触发后总计持仓：
                      </td>
                      <td className="px-6 py-5 text-red-500 text-xl italic">
                        {levels[levels.length - 1].cumulativeShares / 100} 手
                      </td>
                      <td className="px-6 py-5 text-green-400 text-xl">
                        {formatCurrency(totalPlannedCost)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              
              <div className="p-6 bg-slate-900/40 text-[10px] text-slate-500 leading-relaxed grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-slate-800">
                <div className="space-y-2">
                  <p className="font-bold text-slate-400 border-b border-slate-800 pb-1 mb-2 uppercase tracking-widest">💡 仓位逻辑更新说明 (v1.4)</p>
                  <p>• <span className="text-red-500 font-bold">资金利用率优化</span>：旧版本按固定比例预分配资金，因 100 股整手限制导致大量资金闲置。新版本采用 <span className="text-red-500 font-bold">余利递延算法</span>，上一档买完剩下的钱会自动加到下一档的预算中，确保总手数最大化。</p>
                  <p>• <span className="text-red-500 font-bold">同步稳定性</span>：修复了同步后价格字段有时无法即时更新的 Bug。</p>
                </div>
                <div className="space-y-2 md:border-l border-slate-800 md:pl-8">
                   <p className="font-bold text-slate-400 border-b border-slate-800 pb-1 mb-2 uppercase tracking-widest">⚠️ 风险提示</p>
                   <p>• 行情数据自动同步自雪球网公开数据。AI 分析策略仅供参考，不构成投资建议。请务必结合个股基本面与市场情绪自主决策。</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 glass border-t border-slate-800 py-3 px-8 text-[10px] text-slate-600 flex justify-between items-center z-50">
        <div className="flex gap-4">
          <span className="flex items-center gap-1"><i className="fa-solid fa-code-branch text-red-800"></i> v1.4.0 (Carry-over Logic)</span>
          <span className="flex items-center gap-1 text-slate-500"><i className="fa-solid fa-cloud-bolt"></i> Xueqiu Sync Active</span>
        </div>
        <div className="flex gap-2 items-center">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-lg shadow-green-500/50"></div>
          <span className="font-bold text-slate-400 uppercase tracking-widest">Allocation Stable • Funds Maximized</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
