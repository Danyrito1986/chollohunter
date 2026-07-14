-- MIGRACIÓN FASE 7: PERMITIR BORRADO PÚBLICO DE OFERTAS (Para Agente Supervisor)
-- Copia y ejecuta esto en el "SQL Editor" de tu panel de Supabase:

CREATE POLICY "Permitir borrado público de ofertas" 
ON public.offers FOR DELETE 
USING (true);
