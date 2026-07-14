-- Script SQL para inicializar las tablas en Supabase
-- Copia y pega esto en la sección "SQL Editor" de tu panel de Supabase

-- 1. Tabla de Ofertas (Offers)
CREATE TABLE IF NOT EXISTS public.offers (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    "desc" TEXT,
    price NUMERIC NOT NULL,
    old_price NUMERIC NOT NULL,
    store TEXT NOT NULL,
    category TEXT NOT NULL,
    image TEXT,
    link TEXT NOT NULL,
    temp INTEGER DEFAULT 0,
    created_date TIMESTAMPTZ DEFAULT NOW(),
    voted TEXT DEFAULT NULL
);

-- Habilitar acceso de lectura público (Row Level Security - RLS)
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir lectura pública de ofertas" 
ON public.offers FOR SELECT 
USING (true);

CREATE POLICY "Permitir inserción pública de ofertas" 
ON public.offers FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Permitir actualización de temperatura/votos" 
ON public.offers FOR UPDATE 
USING (true);


-- 2. Tabla de Alertas de Precios (Price Alerts)
CREATE TABLE IF NOT EXISTS public.alerts (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
    product_title TEXT NOT NULL,
    product_image TEXT,
    target_price NUMERIC NOT NULL,
    user_email TEXT NOT NULL,
    current_price NUMERIC NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar RLS para alertas
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir inserción pública de alertas" 
ON public.alerts FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Permitir lectura pública de alertas" 
ON public.alerts FOR SELECT 
USING (true);

CREATE POLICY "Permitir borrado público de alertas" 
ON public.alerts FOR DELETE 
USING (true);


-- 3. Insertar los 9 productos iniciales de prueba fotorrealistas
INSERT INTO public.offers (id, title, "desc", price, old_price, store, category, image, link, temp, created_date)
VALUES 
('offer-1', 'Bicicleta Eléctrica Inteligente Smart E-Bike V2 - Autonomía 80km', 'Increíble bicicleta eléctrica de aleación de aluminio con motor de 250W. Equipamiento premium con batería de litio removible de 36V 10Ah, frenos de disco dobles y 3 modos de conducción inteligente. Perfecta para movilidad urbana sostenible.', 13999, 22999, 'AliExpress', 'Deportes', '/images/smart_ebike.jpg', 'https://best.aliexpress.com/item/example-ebike?aff_platform=true&aff_short_key=example123', 145, NOW() - INTERVAL '2 hours'),
('offer-2', 'Laptop Gaming ASUS ROG Zephyrus G14 (2025) AMD Ryzen 9 / RTX 4060', 'Laptop gamer ultra-portátil de 14 pulgadas. Equipado con pantalla ROG Nebula OLED de 120Hz, procesador Ryzen 9, 16GB de RAM DDR5 y SSD de 1TB. El chasis de aluminio es súper premium, resistente y ultra ligero.', 24999, 35999, 'Amazon', 'Tecnología', '/images/gaming_laptop.jpg', 'https://www.amazon.com.mx/dp/B0EXAMPLE?tag=chollohunter-20', 210, NOW() - INTERVAL '5 hours'),
('offer-7', 'Consola PlayStation 5 Slim 1TB Edición Estándar con Lector', 'La nueva consola de videojuegos PS5 en su versión Slim más compacta. Cuenta con disco de estado sólido SSD de 1TB de ultra alta velocidad, gatillos adaptativos y tecnología de audio 3D. Incluye un control inalámbrico DualSense original.', 8499, 11999, 'Amazon', 'Videojuegos', '/images/console.jpg', 'https://www.amazon.com.mx/dp/B0PS5SLIM?tag=chollohunter-20', 198, NOW() - INTERVAL '8 hours'),
('offer-3', 'Audífonos Inalámbricos Sony WH-1000XM5 Cancelación de Ruido Activa', 'Los reyes indiscutibles de la cancelación de ruido ahora a un precio espectacular. Disfruta de hasta 30 horas de batería, controles táctiles intuitivos, audio de alta resolución y estuche de viaje premium incluido.', 5499, 8499, 'Amazon', 'Tecnología', '/images/headphones.jpg', 'https://www.amazon.com.mx/dp/B0SONYXM5?tag=chollohunter-20', 185, NOW() - INTERVAL '12 hours'),
('offer-9', 'Dron Profesional AeroNav 4K Pro - Estabilización de 3 Ejes', 'Dron cuadricóptero profesional con cámara 4K UHD. Posee un alcance de transmisión de hasta 5km de distancia, batería inteligente con duración de 30 minutos de vuelo continuo y GPS dual para un retorno seguro a casa.', 6999, 9999, 'eBay', 'Tecnología', '/images/drone.jpg', 'https://www.ebay.com/itm/aeronav-drone-4k-example', 130, NOW() - INTERVAL '18 hours'),
('offer-4', 'Teclado Mecánico Custom Keychron Q1 Max RGB - Switches Brown', 'Teclado mecánico premium layout 75% hot-swappable. Conexión inalámbrica dual de 2.4GHz y Bluetooth 5.1. Cuenta con un cuerpo de aluminio sólido CNC y amortiguación de sonido de doble junta.', 2999, 4299, 'eBay', 'Videojuegos', '/images/keyboard.jpg', 'https://www.ebay.com/itm/keychron-q1-max-example?mkevt=1&mkcid=1&toolid=10001', 85, NOW() - INTERVAL '24 hours'),
('offer-5', 'Smartwatch Deportivo TicWatch Pro 5 Android WearOS - Pantalla Dual', 'Equipado con procesador Snapdragon W5+ Gen 1, batería de hasta 80 horas en Modo Inteligente y pantalla dual de ultra-bajo consumo energético. Monitoreo avanzado de salud y barómetro.', 3699, 5999, 'Amazon', 'Tecnología', '/images/smartwatch.jpg', 'https://www.amazon.com.mx/dp/B0TICWATCH5?tag=chollohunter-20', 112, NOW() - INTERVAL '36 hours'),
('offer-8', 'Tenis Deportivos Running Aeon Flightforce - Amortiguación Máxima', 'Diseño ergonómico y ultra-ligero para corredores exigentes. Suela con tecnología de retorno de energía activa y malla tejida transpirable. Gran agarre en asfalto húmedo y seco.', 1599, 2499, 'AliExpress', 'Moda', '/images/sneakers.jpg', 'https://best.aliexpress.com/item/sneakers-aeon-example', 95, NOW() - INTERVAL '42 hours'),
('offer-6', 'Freidora de Aire Digital Cecotec Cecofry Dual 9000 - Capacidad 9 Litros', 'Freidora de aire con doble cubeta y temperatura regulable independiente. Cuenta con 2850W de potencia, 8 menús preconfigurados y tecnología PerfectCook para acabados crujientes.', 1999, 3499, 'AliExpress', 'Hogar', '/images/air_fryer.jpg', 'https://best.aliexpress.com/item/cecofry-dual-example', 72, NOW() - INTERVAL '48 hours')
ON CONFLICT (id) DO NOTHING;
