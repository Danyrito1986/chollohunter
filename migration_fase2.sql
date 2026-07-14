-- MIGRACIÓN FASE 2: TABLA DE VOTOS, TRIGGERS Y POLÍTICAS DE SEGURIDAD

-- 1. Crear tabla de votos
CREATE TABLE IF NOT EXISTS public.votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id TEXT REFERENCES public.offers(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    vote_type TEXT CHECK (vote_type IN ('up', 'down')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_user_offer_vote UNIQUE (user_id, offer_id)
);

-- 2. Habilitar RLS en la tabla de votos
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- 3. Crear políticas RLS para votos
CREATE POLICY "Permitir lectura de votos a cualquiera" ON public.votes
    FOR SELECT USING (true);

CREATE POLICY "Permitir a los usuarios autenticados gestionar sus propios votos" ON public.votes
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 4. Trigger para ajustar dinámicamente la temperatura de las ofertas
CREATE OR REPLACE FUNCTION public.adjust_offer_temp()
RETURNS TRIGGER AS $$
DECLARE
    diff INTEGER := 0;
    target_offer_id TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        target_offer_id := NEW.offer_id;
        IF NEW.vote_type = 'up' THEN
            diff := 1;
        ELSE
            diff := -1;
        END IF;
    ELSIF TG_OP = 'DELETE' THEN
        target_offer_id := OLD.offer_id;
        IF OLD.vote_type = 'up' THEN
            diff := -1;
        ELSE
            diff := 1;
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        target_offer_id := NEW.offer_id;
        IF OLD.vote_type = NEW.vote_type THEN
            diff := 0;
        ELSIF OLD.vote_type = 'down' AND NEW.vote_type = 'up' THEN
            diff := 2;
        ELSIF OLD.vote_type = 'up' AND NEW.vote_type = 'down' THEN
            diff := -2;
        END IF;
    END IF;

    IF diff <> 0 THEN
        UPDATE public.offers
        SET temp = temp + diff
        WHERE id = target_offer_id;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Eliminar trigger antiguo si existe
DROP TRIGGER IF EXISTS tr_adjust_offer_temp ON public.votes;

-- Crear el trigger
CREATE TRIGGER tr_adjust_offer_temp
AFTER INSERT OR UPDATE OR DELETE ON public.votes
FOR EACH ROW EXECUTE FUNCTION public.adjust_offer_temp();
