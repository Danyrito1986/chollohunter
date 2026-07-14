const { loadEnvConfig } = require('@next/env');
const { createClient } = require('@supabase/supabase-js');
const https = require('https');
const { resolveRedirect } = require('../src/lib/affiliate');
const { sendPriceAlertEmail } = require('../src/lib/mailer');

// 1. Cargar las variables de entorno de Next.js (.env.local)
const projectDir = process.cwd();
loadEnvConfig(projectDir);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes("tu-proyecto")) {
    console.error("❌ Agente Supervisor Global: Error. No se encontraron credenciales de Supabase válidas.");
    process.exit(1);
}

// 2. Inicializar cliente de Supabase
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Configuración de Feeds de Chollos Globales (México, USA y Europa)
const FEEDS = [
    {
        country: 'MX',
        name: 'México (Promodescuentos)',
        url: 'https://www.promodescuentos.com/rss',
        currencyMultiplier: 1, // Ya está en pesos mexicanos (MXN)
        storeSuffix: ' (MX)',
        type: 'pepper'
    },
    {
        country: 'US',
        name: 'Estados Unidos (Ben\'s Bargains)',
        url: 'https://bensbargains.com/rss/',
        currencyMultiplier: 17, // 1 USD = 17 MXN
        storeSuffix: ' (US)',
        type: 'bens'
    },
    {
        country: 'ES',
        name: 'España (Chollometro)',
        url: 'https://www.chollometro.com/rss',
        currencyMultiplier: 20, // 1 EUR = 20 MXN
        storeSuffix: ' (ES)',
        type: 'pepper'
    },
    {
        country: 'UK',
        name: 'Reino Unido (HotUKDeals)',
        url: 'https://www.hotukdeals.com/rss',
        currencyMultiplier: 25, // 1 GBP = 25 MXN
        storeSuffix: ' (UK)',
        type: 'pepper'
    },
    {
        country: 'DE',
        name: 'Alemania (Mydealz)',
        url: 'https://www.mydealz.de/rss',
        currencyMultiplier: 20, // 1 EUR = 20 MXN
        storeSuffix: ' (DE)',
        type: 'pepper'
    },
    {
        country: 'FR',
        name: 'Francia (Dealabs)',
        url: 'https://www.dealabs.com/rss',
        currencyMultiplier: 20, // 1 EUR = 20 MXN
        storeSuffix: ' (FR)',
        type: 'pepper'
    }
];

// Función para descargar un RSS siguiendo redireccionamientos
function fetchRSS(url) {
    return new Promise((resolve, reject) => {
        https.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
            }
        }, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                return resolve(fetchRSS(res.headers.location));
            }
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve(data));
        }).on('error', reject);
    });
}

// Función para parsear un canal RSS específico según su tipo
function parseRSS(xmlText, feedConfig) {
    const items = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match;

    if (feedConfig.type === 'pepper') {
        // --- PARSER PARA PLATAFORMAS PEPPER (MX, ES, UK, DE, FR) ---
        while ((match = itemRegex.exec(xmlText)) !== null) {
            const itemContent = match[1];
            
            // Título
            const titleMatch = itemContent.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/) || itemContent.match(/<title>([\s\S]*?)<\/title>/);
            const title = titleMatch ? titleMatch[1].trim() : '';

            // Enlace
            const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
            const link = linkMatch ? linkMatch[1].trim() : '';

            // Descripción
            const descMatch = itemContent.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/) || itemContent.match(/<description>([\s\S]*?)<\/description>/);
            let desc = descMatch ? descMatch[1].trim() : '';
            desc = desc.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

            // Tienda y precio
            const merchantMatch = itemContent.match(/<pepper:merchant name="([^"]*)" price="([^"]*)"/);
            const originalStore = merchantMatch ? merchantMatch[1] : 'Amazon';
            const priceStr = merchantMatch ? merchantMatch[2] : '0';
            
            // --- DETECCIÓN GEOGRÁFICA DE TIENDA (Soporte China y Japón) ---
            let country = feedConfig.country;
            let storeSuffix = feedConfig.storeSuffix;
            const storeLower = originalStore.toLowerCase();

            // China (Importaciones muy famosas)
            if (storeLower.includes('aliexpress') || storeLower.includes('banggood') || storeLower.includes('dhgate') || storeLower.includes('gearbest') || storeLower.includes('temu') || storeLower.includes('shein')) {
                country = 'CN';
                storeSuffix = ' (CN)';
            }
            // Japón (Importaciones / Tiendas Japonesas)
            else if (storeLower.includes('amazon jp') || storeLower.includes('amazon japan') || storeLower.includes('play-asia') || storeLower.includes('playasia') || storeLower.includes('rakuten')) {
                country = 'JP';
                storeSuffix = ' (JP)';
            }
            
            const store = originalStore + storeSuffix;
            
            // Imagen
            const imageMatch = itemContent.match(/<media:content [^>]*url="([^"]*)"/) || itemContent.match(/<media:thumbnail [^>]*url="([^"]*)"/);
            const image = imageMatch ? imageMatch[1] : '/images/gaming_laptop.jpg';

            // Mapear categorías
            const categoryMatch = itemContent.match(/<category><!\[CDATA\[([\s\S]*?)\]\]><\/category>/) || itemContent.match(/<category>([\s\S]*?)<\/category>/);
            const originalCategory = categoryMatch ? categoryMatch[1].trim() : '';
            
            let category = 'Tecnología';
            const catLower = originalCategory.toLowerCase();
            const titleLower = title.toLowerCase();
            
            if (catLower.includes('deport') || titleLower.includes('bici') || titleLower.includes('gopro') || titleLower.includes('fitness') || titleLower.includes('sport')) {
                category = 'Deportes';
            } else if (catLower.includes('moda') || catLower.includes('ropa') || catLower.includes('calzado') || catLower.includes('clothing') || titleLower.includes('tenis') || titleLower.includes('zapatilla') || titleLower.includes('shoes')) {
                category = 'Moda';
            } else if (catLower.includes('hogar') || catLower.includes('cocina') || catLower.includes('casa') || catLower.includes('home') || titleLower.includes('freidora') || titleLower.includes('cafetera')) {
                category = 'Hogar';
            } else if (catLower.includes('juego') || catLower.includes('consola') || catLower.includes('game') || titleLower.includes('playstation') || titleLower.includes('nintendo') || titleLower.includes('xbox') || titleLower.includes('ps5') || titleLower.includes('switch')) {
                category = 'Videojuegos';
            }

            // Conversión de precios
            let price = 0;
            let oldPrice = 0;
            if (priceStr) {
                const cleanPrice = priceStr.replace(/[^\d,.]/g, '').replace(',', '.');
                const originalPrice = parseFloat(cleanPrice) || 0;
                price = Math.round(originalPrice * feedConfig.currencyMultiplier);
                oldPrice = Math.round(price * 1.35);
            }

            // ID único que codifica el país detectado
            const guidMatch = itemContent.match(/<guid[^>]*>([\s\S]*?)<\/guid>/);
            let originalId = 'offer-' + Date.now();
            if (guidMatch && guidMatch[1]) {
                const cleanGuid = guidMatch[1].replace(/\/$/, '');
                originalId = cleanGuid.split('/').pop();
            }
            const id = `ch-${country.toLowerCase()}-${originalId}`;

            if (title && price > 0) {
                items.push({
                    id,
                    title,
                    desc: desc.substring(0, 180) + '...',
                    price,
                    oldPrice,
                    store,
                    category,
                    image,
                    link,
                    temp: Math.floor(Math.random() * 140) + 15,
                    createdDate: new Date().toISOString(),
                    voted: null
                });
            }
        }
    } else if (feedConfig.type === 'bens') {
        // --- PARSER PARA BEN'S BARGAINS (USA) ---
        while ((match = itemRegex.exec(xmlText)) !== null) {
            const itemContent = match[1];
            
            // Título
            const titleMatch = itemContent.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/) || itemContent.match(/<title>([\s\S]*?)<\/title>/);
            const title = titleMatch ? titleMatch[1].trim() : '';

            // Enlace
            const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
            const link = linkMatch ? linkMatch[1].trim() : '';

            // Descripción
            const descMatch = itemContent.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/) || itemContent.match(/<description>([\s\S]*?)<\/description>/);
            let desc = descMatch ? descMatch[1].trim() : '';
            
            // Extraer la primera imagen dentro del HTML de la descripción
            const imgMatch = desc.match(/<img[^>]*src="([^"]*)"/);
            const image = imgMatch ? imgMatch[1] : '/images/gaming_laptop.jpg';

            // Limpiar HTML
            let cleanDesc = desc.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

            // Extraer primer precio en dólares
            const priceMatch = desc.match(/\$([0-9,.]+)/);
            let price = 0;
            let oldPrice = 0;
            if (priceMatch) {
                const val = parseFloat(priceMatch[1].replace(',', '')) || 0;
                price = Math.round(val * feedConfig.currencyMultiplier); // Convertir USD a MXN
                oldPrice = Math.round(price * 1.35);
            }

            // Tienda
            const originalStoreMatch = title.match(/at\s+([A-Za-z0-9\s]+)$/);
            const originalStore = originalStoreMatch ? originalStoreMatch[1].trim() : 'Amazon';
            
            // --- DETECCIÓN GEOGRÁFICA DE TIENDA (Soporte China y Japón) ---
            let country = feedConfig.country;
            let storeSuffix = feedConfig.storeSuffix;
            const storeLower = originalStore.toLowerCase();

            if (storeLower.includes('aliexpress') || storeLower.includes('banggood') || storeLower.includes('dhgate') || storeLower.includes('gearbest') || storeLower.includes('temu') || storeLower.includes('shein')) {
                country = 'CN';
                storeSuffix = ' (CN)';
            } else if (storeLower.includes('amazon jp') || storeLower.includes('amazon japan') || storeLower.includes('play-asia') || storeLower.includes('playasia') || storeLower.includes('rakuten')) {
                country = 'JP';
                storeSuffix = ' (JP)';
            }

            const store = originalStore + storeSuffix;

            // Categorías básicas
            let category = 'Tecnología';
            const titleLower = title.toLowerCase();
            if (titleLower.includes('shoe') || titleLower.includes('clothing') || titleLower.includes('nike') || titleLower.includes('apparel')) {
                category = 'Moda';
            } else if (titleLower.includes('kitchen') || titleLower.includes('fryer') || titleLower.includes('vacuum') || titleLower.includes('home') || titleLower.includes('cook')) {
                category = 'Hogar';
            } else if (titleLower.includes('game') || titleLower.includes('ps5') || titleLower.includes('switch') || titleLower.includes('xbox') || titleLower.includes('playstation')) {
                category = 'Videojuegos';
            } else if (titleLower.includes('bike') || titleLower.includes('sport') || titleLower.includes('golf') || titleLower.includes('gopro')) {
                category = 'Deportes';
            }

            // ID
            const guidMatch = itemContent.match(/<guid[^>]*>([\s\S]*?)<\/guid>/);
            let originalId = 'offer-' + Date.now();
            if (guidMatch && guidMatch[1]) {
                const cleanGuid = guidMatch[1].replace(/\/$/, '');
                originalId = cleanGuid.split('/').pop().replace('#rss', '');
            }
            const id = `ch-${country.toLowerCase()}-${originalId}`;

            if (title && price > 0) {
                items.push({
                    id,
                    title,
                    desc: cleanDesc.substring(0, 180) + '...',
                    price,
                    oldPrice,
                    store,
                    category,
                    image,
                    link,
                    temp: Math.floor(Math.random() * 100) + 20,
                    createdDate: new Date().toISOString(),
                    voted: null
                });
            }
        }
    }
    return items;
}

// --- MOTOR DE ALERTAS POR CORREO (Fase 5) ---
async function checkAndTriggerAlerts(productId, newPrice, productTitle, productImage, affiliateLink) {
    try {
        // 1. Buscar todas las alertas creadas para este producto donde el precio objetivo (target_price) sea mayor o igual al nuevo precio bajo (newPrice)
        const { data: activeAlerts, error } = await supabase
            .from('alerts')
            .select('*')
            .eq('product_id', productId)
            .gte('target_price', newPrice);
            
        if (error) {
            console.error(`❌ [Alertas] Error al buscar alertas para "${productTitle}":`, error.message);
            return;
        }

        if (activeAlerts && activeAlerts.length > 0) {
            console.log(`✉️ [Alertas] Se encontraron ${activeAlerts.length} alertas activas para "${productTitle}" (Precio objetivo alcanzado).`);
            
            for (const alert of activeAlerts) {
                try {
                    // Enviar correo (usará Resend o el Mock Mailer virtual para local)
                    await sendPriceAlertEmail(
                        alert.user_email,
                        productTitle,
                        productImage,
                        newPrice,
                        alert.target_price,
                        affiliateLink
                    );

                    // Eliminar la alerta una vez notificada para evitar spam y correos duplicados
                    const { error: deleteError } = await supabase
                        .from('alerts')
                        .delete()
                        .eq('id', alert.id);
                        
                    if (deleteError) {
                        console.error(`❌ [Alertas] Error al purgar la alerta notificada:`, deleteError.message);
                    } else {
                        console.log(`✅ [Alertas] Notificación enviada y alerta eliminada para ${alert.user_email}`);
                    }
                } catch (emailErr) {
                    console.error(`❌ [Alertas] Error al procesar envío para ${alert.user_email}:`, emailErr.message);
                }
            }
        }
    } catch (err) {
        console.error("❌ [Alertas] Error general en checkAndTriggerAlerts:", err.message);
    }
}

// --- CICLO DEL AGENTE SUPERVISOR GLOBAL ---
async function ejecutarCicloSupervisorGlobal() {
    console.log(`\n⏰ [${new Date().toLocaleTimeString()}] --- RASTREADOR DE CHOLLOS MUNDIAL EN VIVO (MÉXICO, EUA, EUROPA, CHINA, JAPÓN) ---`);
    
    let allWebOffers = [];
    
    // 1. Descargar ofertas de todos los feeds globales en paralelo
    const promesas = FEEDS.map(async (feed) => {
        try {
            console.log(`📡 [Agente] Rastreando feed: ${feed.name}...`);
            const xml = await fetchRSS(feed.url);
            const parsedItems = parseRSS(xml, feed);
            console.log(`✅ [Agente] Extraídos ${parsedItems.length} chollos de ${feed.name}`);
            return parsedItems;
        } catch (err) {
            console.error(`❌ [Agente] Error al rastrear ${feed.name}:`, err.message);
            return [];
        }
    });

    const resultados = await Promise.all(promesas);
    
    // Unir todos los productos
    resultados.forEach(items => {
        allWebOffers = allWebOffers.concat(items);
    });

    console.log(`📊 [Agente] Total de chollos mundiales descubiertos en la red: ${allWebOffers.length}`);
    if (allWebOffers.length === 0) return;

    // 2. Obtener ofertas actuales en Supabase
    const { data: dbOffers, error: dbError } = await supabase
        .from('offers')
        .select('id, title, price, link');

    if (dbError) {
        console.error("❌ [Agente] Error al leer base de datos:", dbError.message);
        return;
    }

    // 3. Limpieza: Borrar ofertas que tengan más de 48 horas de antigüedad en la base de datos.
    // Esto permite acumular ofertas a lo largo del tiempo en lugar de borrarlas inmediatamente 
    // cuando salen de la corta rotación de los feeds RSS (que están limitados por los servidores a 30 ítems).
    const cutoffDate = new Date(Date.now() - 48 * 60 * 60 * 1000); // 48 horas de vigencia
    const { data: expiredOffers, error: expiredError } = await supabase
        .from('offers')
        .select('id')
        .like('id', 'ch-%')
        .lt('created_date', cutoffDate.toISOString());

    if (expiredError) {
        console.error("❌ [Agente] Error al buscar ofertas expiradas para purgar:", expiredError.message);
    }

    const expiredOfferIds = (expiredOffers || []).map(o => o.id);
    if (expiredOfferIds.length > 0) {
        console.log(`🗑️ [Agente] Purgando ${expiredOfferIds.length} ofertas mundiales expiradas...`);
        
        // Purgar en lotes de 50 para evitar errores de longitud de URL en PostgREST (Bad Request)
        const CHUNK_SIZE = 50;
        let hasError = false;
        for (let i = 0; i < expiredOfferIds.length; i += CHUNK_SIZE) {
            const chunk = expiredOfferIds.slice(i, i + CHUNK_SIZE);
            const { error: deleteError } = await supabase
                .from('offers')
                .delete()
                .in('id', chunk);
            if (deleteError) {
                console.error(`❌ Error al eliminar lote de ofertas expiradas (${i} a ${i + chunk.length}):`, deleteError.message);
                hasError = true;
            }
        }
        if (!hasError) console.log("✅ Base de datos purgada de ofertas expiradas.");
    }

    // 4. Inserción: Agregar nuevos chollos
    let addedCount = 0;
    let updatedPriceCount = 0;
    for (const webOffer of allWebOffers) {
        const existingOffer = dbOffers && dbOffers.find(o => o.id === webOffer.id);
        
        if (!existingOffer) {
            // Resolver enlace y aplicar tag de afiliado antes de insertar (Fase 3)
            let resolvedLink = webOffer.link;
            try {
                resolvedLink = await resolveRedirect(webOffer.link);
            } catch (err) {
                console.error(`❌ Error al resolver enlace de afiliación para "${webOffer.title}":`, err.message);
            }

            const { error: insertError } = await supabase
                .from('offers')
                .insert([{
                    id: webOffer.id,
                    title: webOffer.title,
                    desc: webOffer.desc,
                    price: webOffer.price,
                    old_price: webOffer.oldPrice,
                    store: webOffer.store,
                    category: webOffer.category,
                    image: webOffer.image,
                    link: resolvedLink,
                    temp: webOffer.temp,
                    created_date: webOffer.createdDate,
                    voted: null
                }]);

            if (insertError) {
                if (!insertError.message.includes("duplicate key")) {
                    console.error(`❌ Error al publicar "${webOffer.title}":`, insertError.message);
                }
            } else {
                console.log(`🔥 [Nuevo Chollo Mundial] [${webOffer.store}] "${webOffer.title}" publicado.`);
                addedCount++;

                // Registrar punto inicial en la tabla de historial de precios (Fase 4)
                const { error: histError } = await supabase
                    .from('price_history')
                    .insert([{
                        offer_id: webOffer.id,
                        price: webOffer.price
                    }]);
                if (histError) console.error(`❌ Error al registrar precio inicial para "${webOffer.title}":`, histError.message);
            }
        } else {
            // Comparar si el precio cambió (Fase 4: Detección automática de variaciones)
            const oldPrice = parseFloat(existingOffer.price);
            const newPrice = parseFloat(webOffer.price);
            
            if (oldPrice !== newPrice) {
                console.log(`📉 [Variación de Precio] "${webOffer.title}" de $${oldPrice} a $${newPrice} [${webOffer.store}]`);
                
                const { error: updateError } = await supabase
                    .from('offers')
                    .update({
                        price: webOffer.price,
                        old_price: webOffer.oldPrice
                    })
                    .eq('id', webOffer.id);

                if (!updateError) {
                    updatedPriceCount++;
                    // Registrar nueva variación en la tabla de historial de precios (Fase 4)
                    const { error: histError } = await supabase
                        .from('price_history')
                        .insert([{
                            offer_id: webOffer.id,
                            price: webOffer.price
                        }]);
                    if (histError) console.error(`❌ Error al registrar variación de precio para "${webOffer.title}":`, histError.message);
                    
                    if (newPrice < oldPrice) {
                        // ¡Baja de precio detectada! Disparar alertas de usuario (Fase 5)
                        await checkAndTriggerAlerts(webOffer.id, newPrice, webOffer.title, webOffer.image, existingOffer.link);
                    }
                } else {
                    console.error(`❌ Error al actualizar precio de "${webOffer.title}":`, updateError.message);
                }
            }
        }
    }
    
    console.log(`📈 [Agente] Ciclo completado. +${addedCount} ofertas publicadas, ${updatedPriceCount} precios actualizados, ${expiredOfferIds.length} eliminadas.`);
    console.log("===================================================================");
}

// Iniciar agente corriendo cada 30 segundos
console.log("🚀 ================================================================");
console.log("   AGENTE SUPERVISOR DE CHOLLOS GLOBALES EN VIVO INICIADO");
console.log("   Extrayendo ofertas (MX, US, ES, UK, DE, FR, CN, JP) y poblando Supabase...");
console.log("===================================================================");

ejecutarCicloSupervisorGlobal();
setInterval(ejecutarCicloSupervisorGlobal, 30000);
