-- MIGRACIÓN FASE 9: PANEL DE GESTIÓN DE ALERTAS, COMENTARIOS Y NOTIFICACIONES PUSH

-- ==========================================
-- FASE 2: GESTIÓN DE ALERTAS PROPIAS
-- ==========================================
-- 1. Añadir columna user_id en la tabla alerts vinculada a auth.users
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. Actualizar políticas RLS de alertas para mayor privacidad
DROP POLICY IF EXISTS "Permitir lectura pública de alertas" ON public.alerts;
CREATE POLICY "Permitir lectura de alertas propias" ON public.alerts
    FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Permitir borrado público de alertas" ON public.alerts;
CREATE POLICY "Permitir borrado de alertas propias" ON public.alerts
    FOR DELETE USING (auth.uid() = user_id OR user_id IS NULL);


-- ==========================================
-- FASE 3: FORO DE COMENTARIOS EN CHOLLOS
-- ==========================================
-- 1. Crear tabla de comentarios
CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id TEXT NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    user_email TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Habilitar Seguridad RLS
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- 3. Crear Políticas de Seguridad RLS
CREATE POLICY "Permitir lectura pública de comentarios" 
    ON public.comments FOR SELECT USING (true);

CREATE POLICY "Permitir inserción de comentarios a autenticados" 
    ON public.comments FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Permitir borrado de comentarios propios" 
    ON public.comments FOR DELETE USING (auth.uid() = user_id);


-- ==========================================
-- FASE 5: NOTIFICACIONES WEB PUSH
-- ==========================================
-- 1. Crear tabla de suscripciones Push
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    subscription_json TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Habilitar Seguridad RLS
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- 3. Políticas de RLS para suscripciones Push
CREATE POLICY "Permitir a cualquiera registrar una suscripción" 
    ON public.push_subscriptions FOR INSERT WITH CHECK (true);

CREATE POLICY "Permitir lectura de suscripciones propias" 
    ON public.push_subscriptions FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Permitir borrado de suscripciones propias" 
    ON public.push_subscriptions FOR DELETE USING (auth.uid() = user_id OR user_id IS NULL);
