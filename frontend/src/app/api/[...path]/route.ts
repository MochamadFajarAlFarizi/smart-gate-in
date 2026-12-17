import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const BACKEND_BASE_URL = (process.env.INTERNAL_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

async function forwardRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const targetPath = path.join('/');
  const queryString = request.nextUrl.search;
  const targetUrl = `${BACKEND_BASE_URL}/api/${targetPath}${queryString}`;

  const headers = new Headers();
  const accept = request.headers.get('accept');
  const contentType = request.headers.get('content-type');
  if (accept) headers.set('accept', accept);
  if (contentType) headers.set('content-type', contentType);

  const method = request.method.toUpperCase();
  const hasBody = !['GET', 'HEAD'].includes(method);
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const backendResponse = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: 'no-store',
    });

    const responseHeaders = new Headers();
    const resContentType = backendResponse.headers.get('content-type');
    const resContentDisposition = backendResponse.headers.get('content-disposition');
    if (resContentType) responseHeaders.set('content-type', resContentType);
    if (resContentDisposition) responseHeaders.set('content-disposition', resContentDisposition);
    responseHeaders.set('cache-control', 'no-store, no-cache, must-revalidate');

    const responseBuffer = await backendResponse.arrayBuffer();

    return new NextResponse(responseBuffer, {
      status: backendResponse.status,
      headers: responseHeaders,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: 'Tidak dapat terhubung ke layanan Backend API.',
        error_code: 'BACKEND_UNREACHABLE',
        detail: error instanceof Error ? error.message : 'Unknown proxy error',
      },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return forwardRequest(request, context);
}

export async function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return forwardRequest(request, context);
}

export async function PUT(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return forwardRequest(request, context);
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return forwardRequest(request, context);
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return forwardRequest(request, context);
}
