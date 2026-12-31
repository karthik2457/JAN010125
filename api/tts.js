module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const { text } = body;

  if (!text) {
    return res.status(400).json({ error: 'Missing text in request body' });
  }

  const apiKey = process.env.SONEX_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing SONEX_API_KEY' });
  }

  try {
    const response = await fetch('https://api.sonexlabs.com/v1/speech', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        voice_id: 'u7wybybi8x',
        language: 'auto',
        output_format: 'mp3'
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).json({ error: 'Sonex Labs error', details: errorText });
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    return res.status(200).send(audioBuffer);
  } catch (err) {
    return res.status(500).json({ error: 'TTS generation failed', details: String(err) });
  }
};