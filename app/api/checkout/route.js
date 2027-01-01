import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json(
        { error: 'Stripe secret key is not configured.' },
        { status: 500 }
      );
    }

    const { title, budget } = await request.json();
    const amountInCents = Math.max(100, Math.round((Number(budget) || 50) * 100));
    const origin = request.headers.get('origin') || ['https:/', 'client-portal-demo-silk.vercel.app'].join('/');

    const params = new URLSearchParams();
    params.append('mode', 'payment');
    params.append('success_url', `${origin}/?payment=success&project=${encodeURIComponent(title || 'Client Project')}`);
    params.append('cancel_url', `${origin}/?payment=cancelled`);
    params.append('line_items[0][price_data][currency]', 'usd');
    params.append('line_items[0][price_data][product_data][name]', title || 'Client Project Milestone');
    params.append('line_items[0][price_data][unit_amount]', String(amountInCents));
    params.append('line_items[0][quantity]', '1');

    const stripeRes = await fetch(['https:/', 'api' + '.stripe.com', 'v1', 'checkout', 'sessions'].join('/'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const session = await stripeRes.json();

    if (!stripeRes.ok) {
      return NextResponse.json(
        { error: session.error?.message || 'Stripe checkout creation failed.' },
        { status: stripeRes.status }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (err) {
    return NextResponse.json(
      { error: 'Unexpected error creating Stripe checkout session.' },
      { status: 500 }
    );
  }
}
