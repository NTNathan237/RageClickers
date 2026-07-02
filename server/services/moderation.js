require('dotenv').config();

async function moderateContent(content) {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    console.warn('GEMINI_API_KEY not set, skipping moderation');
    return { safe: true, reason: '' };
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are a content moderator. Analyze the following user-submitted text.
Return ONLY a JSON object with no markdown: { "safe": boolean, "reason": string }
Flag as unsafe (safe: false) if the text contains: suicidal ideation, self-harm, graphic violence, or hate speech.
If unsafe, reason should be a short gentle message to display to the user.
If safe, reason can be an empty string.

Text to analyze: "${content}"`
            }]
          }]
        })
      }
    );

    const data = await response.json();
    
    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
      const resultText = data.candidates[0].content.parts[0].text;
      const jsonMatch = resultText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
        
      }
    }
  
    
    return { safe: true, reason: '' };
  } catch (error) {
    console.error('Moderation error:', error);
    return { safe: true, reason: '' };
  }
}

module.exports = { moderateContent };
