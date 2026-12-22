const AppError = require('./AppError');

const DEFAULT_MODEL_CHAIN = [
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
];

/**
 * Calls Google Gemini generateContent REST API with automatic model fallback
 * on transient unavailability (404/429/503). Keeps API key strictly server-side.
 */
const generateWithGemini = async ({
  systemInstruction,
  contents,
  temperature = 0.6,
  maxOutputTokens = 700,
}) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AppError(
      'AI features are not configured on this server (missing GEMINI_API_KEY).',
      503
    );
  }

  const preferred = process.env.GEMINI_MODEL?.trim();
  const modelsToTry = preferred
    ? [preferred, ...DEFAULT_MODEL_CHAIN.filter((m) => m !== preferred)]
    : DEFAULT_MODEL_CHAIN;

  const payload = {
    ...(systemInstruction
      ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
      : {}),
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens,
    },
  };

  let lastErrorMessage = 'AI service is temporarily unavailable.';

  for (const model of modelsToTry) {
    const cleanModel = model.replace(/^models\//, '');
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${cleanModel}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12000),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const text = (data.candidates?.[0]?.content?.parts || [])
          .map((p) => p.text || '')
          .join('')
          .trim();

        if (text) {
          return { text, model: cleanModel };
        }
        lastErrorMessage = 'Received an empty response from AI assistant.';
        continue;
      }

      lastErrorMessage = data?.error?.message || `Gemini API returned status ${response.status}`;

      // Retry next model only on model deprecation or transient capacity/rate limits
      if ([404, 429, 500, 503].includes(response.status)) {
        continue;
      }

      throw new AppError(`AI request failed: ${lastErrorMessage}`, 502);
    } catch (err) {
      if (err instanceof AppError) throw err;
      lastErrorMessage = err.message || 'Network error while reaching AI service';
    }
  }

  throw new AppError(`AI service unavailable right now: ${lastErrorMessage}`, 503);
};

module.exports = { generateWithGemini };
