import Anthropic from '@anthropic-ai/sdk';

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers['authorization'];
  if (!authHeader || authHeader !== `Bearer ${process.env.API_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { rawNotes, projectName, suburb, date } = req.body;

  if (!rawNotes) {
    return res.status(400).json({ error: 'rawNotes is required' });
  }

  try {
    const client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    const prompt = `You are a construction site diary assistant for Australian residential construction projects.

Project: ${projectName || 'Unknown'}
Suburb: ${suburb || 'Unknown'}
Date: ${date || 'Unknown'}

Raw notes from site supervisor:
${rawNotes}

Please structure these notes into a professional site diary entry with the following sections:
1. WORK COMPLETED TODAY - bullet points of all work done
2. TRADES ON SITE - list of tradespeople/contractors present
3. MATERIALS DELIVERED - any materials or deliveries
4. ISSUES & OBSERVATIONS - problems, concerns, or notable observations
5. NEXT STEPS - planned work for next visit

Keep the language professional and concise. Use Australian construction terminology. If information for a section is not mentioned, write "None noted".

Return ONLY the structured diary entry, no preamble.`;

    const message = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const structuredNotes = message.content[0].text;

    return res.status(200).json({
      success: true,
      structuredNotes: structuredNotes,
    });
  } catch (error) {
    console.error('Claude API error:', error);
    return res.status(500).json({
      error: 'Failed to process notes',
      details: error.message,
    });
  }
}
