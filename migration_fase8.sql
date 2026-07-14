-- MIGRACIÓN FASE 8: REGISTRO DE OFERTAS PUBLICADAS EN REDES SOCIALES

-- 1. Crear tabla de registro de publicaciones
CREATE TABLE IF NOT EXISTS public.published_offers (
    offer_id TEXT PRIMARY KEY REFERENCES public.offers(id) ON DELETE CASCADE,
    published_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Habilitar RLS
ALTER TABLE public.published_offers ENABLE ROW LEVEL SECURITY;

-- 3. Crear Políticas de Seguridad RLS
CREATE POLICY "Permitir lectura pública de publicados"
    ON public.published_offers FOR SELECT USING (true);

CREATE POLICY "Permitir inserción pública de publicados"
    ON public.published_offers FOR INSERT WITH CHECK (true);
