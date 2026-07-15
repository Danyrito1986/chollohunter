// Módulo de Parseo e Inyección Automática de Afiliados (Fase 3)

// Configuración de Tags de Afiliados por Tienda y Región
// Se leen de variables de entorno con fallbacks de producción predeterminados
const AMAZON_TAGS = {
    'mx': process.env.AFFILIATE_TAG_AMAZON_MX || 'chollohuntermx-20',
    'com': process.env.AFFILIATE_TAG_AMAZON_US || 'chollohunterus-20',
    'es': process.env.AFFILIATE_TAG_AMAZON_ES || 'chollohunteres-21',
    'co.uk': process.env.AFFILIATE_TAG_AMAZON_UK || 'chollohunteruk-21',
    'de': process.env.AFFILIATE_TAG_AMAZON_DE || 'chollohunterde-21',
    'fr': process.env.AFFILIATE_TAG_AMAZON_FR || 'chollohunterfr-21',
    'co.jp': process.env.AFFILIATE_TAG_AMAZON_JP || 'chollohunterjp-22',
};

const ALIEXPRESS_SUBID = process.env.AFFILIATE_TAG_ALIEXPRESS_SUBID || 'chollohunter';
const EBAY_CAMPID = process.env.AFFILIATE_TAG_EBAY_CAMPID || '5339023456';

/**
 * Identifica la región de un dominio de Amazon
 */
function getAmazonRegion(hostname) {
    const parts = hostname.split('.');
    if (parts.length < 2) return 'com';
    
    // Casos especiales como amazon.co.jp o amazon.co.uk
    if (hostname.includes('co.uk')) return 'co.uk';
    if (hostname.includes('co.jp')) return 'co.jp';
    if (hostname.includes('.com.mx')) return 'mx';
    
    const tld = parts[parts.length - 1];
    if (AMAZON_TAGS[tld]) {
        return tld;
    }
    return 'com'; // default a US
}

/**
 * Limpia y asocia el tag de afiliado a una URL directa
 */
function cleanAndInjectAffiliate(urlString) {
    try {
        if (!urlString) return '';
        
        let url = new URL(urlString);
        const hostname = url.hostname.toLowerCase();
        
        // 1. AMAZON
        if (hostname.includes('amazon.')) {
            const region = getAmazonRegion(hostname);
            const tag = AMAZON_TAGS[region] || AMAZON_TAGS['com'];
            
            // Eliminar parámetros de rastreo existentes
            const params = new URLSearchParams(url.search);
            params.delete('tag');
            params.delete('ref');
            params.delete('ref_');
            params.delete('qid');
            params.delete('sr');
            
            // Inyectar nuestro tag de afiliado
            params.set('tag', tag);
            
            // Reconstruir URL limpia
            url.search = params.toString();
            return url.toString();
        }
        
        // 2. ALIEXPRESS
        if (hostname.includes('aliexpress.')) {
            const params = new URLSearchParams(url.search);
            // Limpiar tracks del vendedor
            params.delete('aff_platform');
            params.delete('aff_trace_key');
            params.delete('sk');
            
            // Inyectar subid de seguimiento
            params.set('subid', ALIEXPRESS_SUBID);
            
            url.search = params.toString();
            return url.toString();
        }
        
        // 3. EBAY
        if (hostname.includes('ebay.')) {
            const params = new URLSearchParams(url.search);
            params.set('campid', EBAY_CAMPID);
            params.set('customid', 'chollohunter');
            
            url.search = params.toString();
            return url.toString();
        }
        
        // Si no coincide con ninguna tienda conocida, devolver limpia
        return urlString;
    } catch (e) {
        console.error("Error al procesar enlace de afiliación:", e.message);
        return urlString;
    }
}

/**
 * Convierte un enlace de hilo de Pepper (Promodescuentos, Chollometro, etc.)
 * en su enlace de redirección directa (/visit/thread/<id>)
 */
function convertPepperUrlToVisitUrl(urlString) {
    try {
        const url = new URL(urlString);
        const hostname = url.hostname.toLowerCase();
        
        let domain = '';
        if (hostname.includes('promodescuentos.com')) domain = 'promodescuentos.com';
        else if (hostname.includes('chollometro.com')) domain = 'chollometro.com';
        else if (hostname.includes('hotukdeals.com')) domain = 'hotukdeals.com';
        else if (hostname.includes('mydealz.de')) domain = 'mydealz.de';
        else if (hostname.includes('dealabs.com')) domain = 'dealabs.com';
        
        if (domain) {
            // Capturar la ID del hilo al final de la ruta (dígitos finales)
            const match = url.pathname.match(/-(\d+)\/?$/) || url.pathname.match(/\/(\d+)\/?$/);
            if (match && match[1]) {
                const threadId = match[1];
                return `https://www.${domain}/visit/thread/${threadId}`;
            }
        }
    } catch (e) {
        console.error("Error al convertir URL de Pepper:", e.message);
    }
    return urlString;
}

/**
 * Extrae la URL de redirección final codificada en el HTML de salida de Pepper
 */
function extractUrlFromPepperHtml(html) {
    try {
        // Buscar el link en el meta refresh: url='...'
        const metaMatch = html.match(/url='([^']+)'/i) || html.match(/url="([^"]+)"/i);
        const redirectUrlString = metaMatch ? metaMatch[1] : null;
        
        if (redirectUrlString) {
            const cleanRedirectUrl = redirectUrlString.replace(/&amp;/g, '&');
            const urlObj = new URL(cleanRedirectUrl);
            const targetUrl = urlObj.searchParams.get('url');
            if (targetUrl) {
                return decodeURIComponent(targetUrl);
            }
        }
        
        // Fallback: buscar en la etiqueta <a> del body
        const aMatch = html.match(/href="([^"]+)"/i) || html.match(/href='([^']+)'/i);
        if (aMatch && aMatch[1]) {
            const cleanRedirectUrl = aMatch[1].replace(/&amp;/g, '&');
            const urlObj = new URL(cleanRedirectUrl);
            const targetUrl = urlObj.searchParams.get('url');
            if (targetUrl) {
                return decodeURIComponent(targetUrl);
            }
        }
    } catch (e) {
        console.error("Error al extraer URL del HTML de Pepper:", e.message);
    }
    return null;
}

/**
 * Resuelve una URL siguiendo los redireccionamientos de forma síncrona en red (Para Backend)
 */
async function resolveRedirect(urlString) {
    try {
        if (!urlString) return '';
        
        // Convertir URL de Pepper a su URL de visita directa (/visit/thread/<id>) si aplica
        const targetUrlString = convertPepperUrlToVisitUrl(urlString);
        const isPepperVisit = targetUrlString.includes('/visit/thread/');
        
        // Evitar procesar URLs directas que ya son del merchant final
        const urlObj = new URL(targetUrlString);
        const hostname = urlObj.hostname.toLowerCase();
        if (hostname.includes('amazon.') || hostname.includes('aliexpress.') || hostname.includes('ebay.')) {
            return cleanAndInjectAffiliate(targetUrlString);
        }
        
        let finalUrl = targetUrlString;
        
        // Timeout de 5 segundos usando AbortController para prevenir cuelgues indefinidos en red
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        
        try {
            if (isPepperVisit) {
                // Hacemos GET para leer el cuerpo HTML con el meta refresh
                const response = await fetch(targetUrlString, {
                    method: 'GET',
                    signal: controller.signal,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
                    }
                });
                clearTimeout(timeoutId);
                
                if (response.ok) {
                    if (response.url && response.url !== targetUrlString) {
                        finalUrl = response.url;
                    } else {
                        const html = await response.text();
                        const extracted = extractUrlFromPepperHtml(html);
                        if (extracted) {
                            finalUrl = extracted;
                        }
                    }
                }
            } else {
                // Si es un acortador estándar (ej: bit.ly, t.co), HEAD es suficiente
                const response = await fetch(targetUrlString, {
                    method: 'HEAD',
                    redirect: 'follow',
                    signal: controller.signal,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
                    }
                });
                clearTimeout(timeoutId);
                finalUrl = response.url || targetUrlString;
            }
        } catch (fetchErr) {
            clearTimeout(timeoutId);
            if (fetchErr.name === 'AbortError') {
                console.warn(`⚠️ Timeout de 5 segundos excedido al resolver redirección para: ${targetUrlString}`);
            } else {
                console.error(`❌ Error al resolver redirección de red:`, fetchErr.message);
            }
        }
        
        return cleanAndInjectAffiliate(finalUrl);
    } catch (err) {
        console.error(`Error al resolver redirección para ${urlString}:`, err.message);
        return cleanAndInjectAffiliate(urlString);
    }
}

module.exports = {
    cleanAndInjectAffiliate,
    resolveRedirect
};
