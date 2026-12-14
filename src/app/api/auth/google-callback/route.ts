import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const formData = await req.formData();
  const credential = formData.get('credential') as string;

  if (!credential) {
    return new Response('Missing credential', { status: 400 });
  }

  const url = new URL('/', req.url);
  const response = NextResponse.redirect(url, 303);
  response.cookies.set('__gis_credential', credential, {
    httpOnly: false,
    secure: true,
    sameSite: 'lax',
    maxAge: 60,
    path: '/',
  });

  return response;
}
