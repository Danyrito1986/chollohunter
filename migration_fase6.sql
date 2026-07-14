-- MIGRACIÓN FASE 6: TABLA DE CLICS PARA ANALÍTICA DE AFILIADOS

-- 1. Crear tabla de clics
CREATE TABLE IF NOT EXISTS public.clicks (
    id SERIAL PRIMARY KEY,
    offer_id TEXT NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
    store TEXT NOT NULL,
    country TEXT NOT NULL,
    clicked_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Habilitar Seguridad RLS
ALTER TABLE public.clicks ENABLE ROW LEVEL SECURITY;

-- 3. Crear Políticas de Seguridad RLS
CREATE POLICY "Permitir lectura pública de clics"
    ON public.clicks FOR SELECT USING (true);

CREATE POLICY "Permitir inserción pública de clics"
    ON public.clicks FOR INSERT WITH CHECK (true);
