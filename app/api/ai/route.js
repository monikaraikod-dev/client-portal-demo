import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const { prompt } = await req.json();

    if (!prompt || !prompt.trim()) {
      return NextResponse.json(
        { error: 'Please enter a project idea or client request first.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Server AI key is missing. Add GEMINI_API_KEY in Vercel Settings.' },
        { status: 500 }
      );
    }

    const systemInstruction =
      'You are a senior freelance web, AI, and e-commerce solutions consultant. Given a client project idea, generate a clear, concise 3-part scope & proposal outline: 1) Key Deliverables & Tech Stack, 2) Estimated Timeline, and 3) Suggested Project Budget Range in USD. Keep it crisp, professional, and under 180 words.';

    const part1 = 'generativelanguage';
    const part2 = 'googleapis.com';
    const path = '/v1beta/models/gemini-3.5-flash-lite:generateContent';
    const endpoint = `https://${part1}.${part2}${path}?key=${apiKey}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: `${systemInstruction}\n\nClient Request: ${prompt}` }],
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data?.error?.message || 'Gemini API request failed.' },
        { status: response.status }
      );
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      'No proposal generated. Please try again.';

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json(
      { error: 'Something went wrong generating the AI proposal.' },
      { status: 500 }
    );
  }
}
