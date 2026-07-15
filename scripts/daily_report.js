const { loadEnvConfig } = require('@next/env');
const { createClient } = require('@supabase/supabase-js');

// 1. Cargar las variables de entorno de Next.js
const projectDir = process.cwd();
loadEnvConfig(projectDir);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const telegramToken = process.env.TELEGRAM_BOT_TOKEN || '8804911352:AAHHtQG4pjoEuteBf0xlYuDqb45O6YEmaA0';
const telegramChatId = process.env.TELEGRAM_CHAT_ID || '6327104096';

// 2. Inicializar cliente de Supabase
if (!supabaseUrl || !supabaseAnonKey) {
    console.error("❌ Reporte Diario: Error. No se encontraron credenciales de Supabase.");
    process.exit(1);
}
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function sendTelegramMessage(text) {
    const url = `https://api.telegram.org/bot${telegramToken}/sendMessage`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: telegramChatId,
                text: text,
                parse_mode: 'HTML',
                disable_web_page_preview: true
            })
        });
        const data = await response.json();
        if (!data.ok) {
            console.error("❌ Error al enviar mensaje a Telegram:", data.description);
        } else {
            console.log("✅ Mensaje enviado a Telegram correctamente.");
        }
    } catch (err) {
        console.error("❌ Error al conectar con Telegram API:", err);
    }
}

async function getSkimlinksCommissions() {
    const clientId = process.env.SKIMLINKS_CLIENT_ID;
    const clientSecret = process.env.SKIMLINKS_CLIENT_SECRET;
    const publisherId = (process.env.NEXT_PUBLIC_SKIMLINKS_PUBLISHER_ID || '').split('X')[0] || '306221';

    if (!clientId || !clientSecret) {
        return {
            configured: false,
            message: "⏳ <i>Skimlinks: Integración en pausa (en espera de aprobación de tu cuenta)</i>"
        };
    }

    try {
        // A. Obtener Token de Acceso
        const tokenResponse = await fetch('https://authentication.skimapis.com/access_token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                client_id: clientId,
                client_secret: clientSecret,
                grant_type: 'client_credentials'
            })
        });

        if (!tokenResponse.ok) {
            throw new Error(`Fallo de autenticación Skimlinks: ${tokenResponse.statusText}`);
        }

        const tokenData = await tokenResponse.json();
        const accessToken = tokenData.access_token;

        // B. Calcular fechas de ayer
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const dateStr = yesterday.toISOString().split('T')[0]; // Formato YYYY-MM-DD

        // C. Consultar reporte de comisiones
        const reportUrl = `https://reporting.skimapis.com/v4/publisher/${publisherId}/commission-report?start_date=${dateStr}&end_date=${dateStr}`;
        const reportResponse = await fetch(reportUrl, {
            headers: { 'Authorization': `Bearer ${accessToken}` }
        });

        if (!reportResponse.ok) {
            throw new Error(`Error en reporte Skimlinks: ${reportResponse.statusText}`);
        }

        const reportData = await reportResponse.json();
        const commissions = reportData.commissions || [];

        let totalComAmount = 0;
        let transactionsCount = 0;
        const merchantCommissions = {};

        commissions.forEach(c => {
            const amount = parseFloat(c.commission_amount || 0);
            totalComAmount += amount;
            transactionsCount += 1;

            const merchantName = c.merchant_name || 'Desconocido';
            merchantCommissions[merchantName] = (merchantCommissions[merchantName] || 0) + amount;
        });

        return {
            configured: true,
            total: totalComAmount,
            count: transactionsCount,
            merchants: merchantCommissions
        };

    } catch (err) {
        console.error("❌ Error al consultar la API de Skimlinks:", err);
        return {
            configured: true,
            error: true,
            message: `❌ <i>Error al conectar con Skimlinks: ${err.message}</i>`
        };
    }
}

async function runReport() {
    console.log("📊 Iniciando generación de reporte diario...");
    
    // A. Estadísticas de clics de las últimas 24 horas en Supabase
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    let totalClicks = 0;
    const storeClicks = {};
    const productClicks = {};

    try {
        const { data: clicks, error } = await supabase
            .from('clicks')
            .select('offer_id, store')
            .gte('clicked_at', last24h);

        if (error) throw error;

        if (clicks) {
            totalClicks = clicks.length;
            clicks.forEach(c => {
                storeClicks[c.store] = (storeClicks[c.store] || 0) + 1;
                productClicks[c.offer_id] = (productClicks[c.offer_id] || 0) + 1;
            });
        }
    } catch (err) {
        console.error("❌ Error al consultar clics de Supabase:", err);
    }

    // B. Buscar el producto más clickeado
    let topProductTitle = "Ninguno";
    let topProductClicks = 0;

    try {
        const keys = Object.keys(productClicks);
        const topProductId = keys.length > 0 ? keys.reduce((a, b) => productClicks[a] > productClicks[b] ? a : b) : null;
        if (topProductId) {
            topProductClicks = productClicks[topProductId];
            const { data: offer } = await supabase
                .from('offers')
                .select('title')
                .eq('id', topProductId)
                .single();
            if (offer) {
                topProductTitle = offer.title;
            }
        }
    } catch (err) {
        console.error("Error al buscar producto top:", err);
    }

    // C. Consultar ganancias de Skimlinks (Mercado Libre, etc.)
    const skimData = await getSkimlinksCommissions();

    // D. Redactar el reporte para Telegram
    let msg = `📊 <b><u>REPORTE DIARIO DE CHOLLOHUNTER</u></b> 📊\n`;
    msg += `📅 Fecha: <i>${new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}</i>\n\n`;

    msg += `📈 <b>TRÁFICO Y CLICS (Últimas 24h):</b>\n`;
    msg += `• Clics totales en la web: <b>${totalClicks}</b> clics\n`;
    
    if (totalClicks > 0) {
        msg += `• Clics por tienda:\n`;
        Object.keys(storeClicks).forEach(store => {
            msg += `   - ${store}: <b>${storeClicks[store]}</b>\n`;
        });
        msg += `• Producto más popular:\n`;
        msg += `   - <i>${topProductTitle}</i> (<b>${topProductClicks}</b> clics)\n`;
    } else {
        msg += `• <i>No se registraron clics en las últimas 24 horas. ¡A calentar esos chollos!</i>\n`;
    }
    msg += `\n`;

    msg += `💰 <b>GANANCIAS Y COMISIONES (Ayer):</b>\n`;
    
    if (skimData.error) {
        msg += `${skimData.message}\n`;
    } else if (!skimData.configured) {
        msg += `${skimData.message}\n`;
    } else {
        msg += `• Transacciones: <b>${skimData.count}</b> ventas\n`;
        msg += `• Comisión Skimlinks: <b>$${skimData.total.toFixed(2)} USD</b>\n`;
        if (skimData.count > 0) {
            msg += `• Ventas por tienda:\n`;
            Object.keys(skimData.merchants).forEach(m => {
                msg += `   - ${m}: <b>$${skimData.merchants[m].toFixed(2)} USD</b>\n`;
            });
        }
    }
    
    msg += `• Amazon Associates:\n`;
    msg += `   - ℹ️ <i>Revisa tu panel de Amazon Associates (ID: <code>chollohunte06-20</code>) para confirmar ventas pendientes.</i>\n\n`;

    msg += `🚀 <i>¡Sigue cazando ofertas y ganando comisiones!</i>`;

    // E. Enviar mensaje por Telegram
    await sendTelegramMessage(msg);
}

runReport();
