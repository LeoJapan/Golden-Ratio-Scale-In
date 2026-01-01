
import { GoogleGenAI } from "@google/genai";
import { StockData, GroundingChunk } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getStockInfo = async (query: string): Promise<{ data: string; sources: GroundingChunk[] }> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `你是一个专业的A股金融数据抓取助手。请使用 Google Search 查询股票 [${query}] 的实时行情。
      必须重点参考雪球网 (xueqiu.com) 的数据。
      
      请严格按以下格式输出（冒号后仅限数字）：
      【最新价】: [数字]
      【30日最高】: [过去30天的最高成交价数字]
      【30日最低】: [过去30天的最低成交价数字]
      【数据来源】: 雪球网
      【行情简评】: [一句话描述]
      
      注意：如果查询不到准确的30日高低点，请提供最近一个月的波动区间估值。`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "无法获取雪球实时数据，请手动输入。";
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    return { data: text, sources };
  } catch (error) {
    console.error("Gemini Error:", error);
    return { data: "服务异常，无法同步雪球数据。", sources: [] };
  }
};

export const analyzeLevels = async (symbol: string, currentPrice: number, levels: any[]): Promise<string> => {
  const levelsSummary = levels.map(l => `${l.label}(${(l.level*100).toFixed(1)}%): ¥${l.price}`).join(', ');
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `针对A股 ${symbol} 当前价 ¥${currentPrice}，基于30日高低点的黄金分割建仓位如下：${levelsSummary}。
      请以资深基金经理角度提供策略建议。重点：
      1. 分析当前价格处于什么位置（高位、中位还是回撤位）？
      2. 针对这5个档位，给出具体的加仓心态建议。
      字数150字内。`,
    });
    return response.text || "分析生成失败。";
  } catch (error) {
    return "暂时无法生成AI策略建议。";
  }
};
