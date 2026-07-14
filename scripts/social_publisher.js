const { loadEnvConfig } = require('@next/env');
const { createClient } = require('@supabase/supabase-js');

// 1. Cargar las variables de entorno de Next.js
const projectDir = process.cwd();
loadEnvConfig(projectDir);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const telegramToken = process.env.TELEGRAM_BOT_TOKEN || '8804911352:AAHHtQG4pjoEuteBf0xlYuDqb45O6YEmaA0';
const telegramChannel = process.env.TELEGRAM_CHANNEL || '@CholloHunter_bot'; // Tu canal de Telegram o fallback

// 2. Inicializar cliente de Supabase
if (!supabaseUrl || !supabaseAnonKey) {
    console.error("❌ Publicador Social: Error. No se encontraron credenciales de Supabase.");
    process.exit(1);
}
const supabase = createClient(supabaseUrl, supabaseAnonKey);

function getOfferCountry(id) {
    if (!id) return 'MX';
    if (id.startsWith('ch-mx-')) return 'MX';
    if (id.startsWith('ch-us-')) return 'US';
    if (id.startsWith('ch-es-')) return 'ES';
    if (id.startsWith('ch-uk-')) return 'UK';
    if (id.startsWith('ch-de-')) return 'DE';
    if (id.startsWith('ch-fr-')) return 'FR';
    if (id.startsWith('ch-cn-')) return 'CN';
    if (id.startsWith('ch-jp-')) return 'JP';
    return 'MX';
}

function getCountryFlag(country) {
    switch (country) {
        case 'MX': return '🇲🇽';
        case 'US': return '🇺🇸';
        case 'ES': return '🇪🇸';
        case 'UK': return '🇬🇧';
        case 'DE': return '🇩🇪';
        case 'FR': return '🇫🇷';
        case 'CN': return '🇨🇳';
        case 'JP': return '🇯🇵';
        default: return '🇲🇽';
    }
}

function formatPrice(val) {
    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN",
        minimumFractionDigits: 0
    }).format(val);
}

async function publishToTelegram(offer) {
    const discountPercent = Math.round(((offer.old_price - offer.price) / offer.old_price) * 100);
    
    let msg = `🔥 <b>¡CHOLLO CALIENTE DETECTADO!</b> 🔥\n\n`;
    msg += `📦 <b>${offer.title}</b>\n\n`;
    
    if (offer.desc) {
        const cleanDesc = offer.desc.length > 150 ? offer.desc.substring(0, 147) + '...' : offer.desc;
        msg += `📝 <i>${cleanDesc}</i>\n\n`;
    }
    
    msg += `💰 <b>Precio de Chollo: ${formatPrice(offer.price)}</b>\n`;
    msg += `❌ Precio Normal: <s>${formatPrice(offer.old_price)}</s>\n`;
    msg += `💥 ¡Ahorras un <b>${discountPercent}%</b>!\n\n`;
    msg += `🏪 Tienda: <b>${offer.store}</b> ${getCountryFlag(getOfferCountry(offer.id))}\n`;
    msg += `🔥 Temperatura: <b>${offer.temp}°C</b>\n\n`;
    msg += `🔗 <b>Consigue la oferta aquí:</b>\n`;
    msg += `👉 <a href="https://www.chollohunter.com.mx">Ver Chollo en CholloHunter</a>`;

    const url = `https://api.telegram.org/bot${telegramToken}/sendMessage`;
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: telegramChannel,
                text: msg,
                parse_mode: 'HTML',
                disable_web_page_preview: false
            })
        });
        
        const data = await response.json();
        if (!data.ok) {
            console.error(`❌ Error al publicar la oferta ${offer.id} en el canal:`, data.description);
            return false;
        }
        
        console.log(`✅ Oferta ${offer.id} publicada en el canal de Telegram con éxito.`);
        return true;
    } catch (err) {
        console.error(`❌ Error de conexión al publicar oferta ${offer.id}:`, err);
        return false;
    }
}

async function runPublisher() {
    console.log("🤖 Iniciando agente publicador de ofertas...");
    
    try {
        // A. Obtener ofertas calientes (Temperatura >= 80) de las últimas 24 horas
        const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const { data: offers, error: offersError } = await supabase
            .from('offers')
            .select('*')
            .gte('created_date', last24h)
            .gte('temp', 80)
            .order('temp', { ascending: false });

        if (offersError) throw offersError;

        if (!offers || offers.length === 0) {
            console.log("ℹ️ No hay ofertas nuevas con temperatura suficiente (>= 80°C) para publicar.");
            return;
        }

        // B. Obtener lista de IDs ya publicados
        const { data: published, error: pubError } = await supabase
            .from('published_offers')
            .select('offer_id');

        if (pubError) throw pubError;

        const publishedIds = new Set((published || []).map(p => p.offer_id));

        // C. Filtrar las ofertas que no han sido publicadas
        const pendingOffers = offers.filter(o => !publishedIds.has(o.id));

        if (pendingOffers.length === 0) {
            console.log("ℹ️ Todas las ofertas calientes ya fueron publicadas anteriormente.");
            return;
        }

        console.log(`📈 Se encontraron ${pendingOffers.length} ofertas pendientes de publicación.`);

        // D. Publicar un máximo de 2 ofertas por ciclo para no saturar el canal
        const offersToPublish = pendingOffers.slice(0, 2);

        for (const offer of offersToPublish) {
            const success = await publishToTelegram(offer);
            if (success) {
                // Registrar publicación en Supabase
                const { error: insertError } = await supabase
                    .from('published_offers')
                    .insert([{ offer_id: offer.id }]);
                
                if (insertError) {
                    console.error(`❌ Error al registrar publicación de ${offer.id} en Supabase:`, insertError.message);
                }
            }
        }
        
        console.log("✅ Ciclo de publicación completado.");

    } catch (err) {
        console.error("❌ Error en el proceso del publicador:", err);
    }
}

runPublisher();
