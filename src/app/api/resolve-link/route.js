import { NextResponse } from 'next/server';
import affiliate from '@/lib/affiliate';

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const targetUrl = searchParams.get('url');
        
        if (!targetUrl) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }
        
        const resolvedUrl = await affiliate.resolveRedirect(targetUrl);
        return NextResponse.json({ resolvedUrl });
    } catch (err) {
        console.error("Error en API de resolución de enlaces:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
