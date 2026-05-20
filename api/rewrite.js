import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const REWRITE_PROMPT = `你是中文学术论文降重专家。对给定文本进行深度改写，最大限度降低查重率。

规则：
1. 同义词替换：普通词汇→学术同义词
2. 句式重构：主动↔被动互换，调整定语状语位置，长短句互换
3. 语序调整：不改变逻辑前提下重组段落句子顺序
4. 保留所有专业术语、数据、引用、人名
5. 保持学术严谨和原意，不增删信息

只输出改写后文本，不要解释。`;

const POLISH_PROMPT = `你是中文学术论文润色专家。对给定文本进行学术语言润色。

规则：
1. 修正语法错误和表达不规范
2. 提升词汇学术化程度
3. 优化句子流畅度和逻辑连贯性
4. 删除冗余，语言精炼
5. 保留术语、数据和原意
6. 不添加原文没有的内容

只输出润色后文本，不要解释。`;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: '仅支持POST请求' });
  }

  try {
    const { text, mode } = req.body;

    if (!text || text.trim().length < 30) {
      return res.status(400).json({ error: '文本至少30字' });
    }

    if (text.length > 8000) {
      return res.status(400).json({ error: '单次最多8000字，请分段处理' });
    }

    const systemPrompt = mode === 'polish' ? POLISH_PROMPT : REWRITE_PROMPT;

    const msg = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      temperature: 0.7,
      system: systemPrompt,
      messages: [{ role: 'user', content: text }],
    });

    const result = msg.content[0].text;

    return res.status(200).json({
      success: true,
      result,
      originalLength: text.length,
      resultLength: result.length,
    });
  } catch (error) {
    console.error('Rewrite error:', error);
    return res.status(500).json({
      success: false,
      error: '处理失败，请稍后重试',
    });
  }
}
