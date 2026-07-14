-- MIGRACIÓN FASE 4: TABLA DE HISTORIAL DE PRECIOS PARA GRÁFICOS REALES

-- 1. Crear tabla de historial de precios
CREATE TABLE IF NOT EXISTS public.price_history (
    id SERIAL PRIMARY KEY,
    offer_id TEXT NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
    price NUMERIC NOT NULL,
    recorded_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Habilitar Seguridad RLS
ALTER TABLE public.price_history ENABLE ROW LEVEL SECURITY;

-- 3. Crear Políticas de Seguridad RLS
CREATE POLICY "Permitir lectura pública de historial de precios"
    ON public.price_history FOR SELECT USING (true);

CREATE POLICY "Permitir inserción pública de historial de precios"
    ON public.price_history FOR INSERT WITH CHECK (true);

-- 4. Poblar datos iniciales basados en las ofertas existentes
-- Inserta un punto inicial para cada oferta registrada en la base de datos
INSERT INTO public.price_history (offer_id, price, recorded_at)
SELECT id, price, NOW() - INTERVAL '1 day'
FROM public.offers;
