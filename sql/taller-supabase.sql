BEGIN;
CREATE TABLE IF NOT EXISTS public.taller_servicios (
  slug varchar(60) PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  categoria varchar(40) NOT NULL,
  descripcion varchar(600) NOT NULL,
  precio_centimos integer NOT NULL CHECK (precio_centimos >= 0),
  minutos integer NOT NULL CHECK (minutos > 0)
);
CREATE TABLE IF NOT EXISTS public.taller_horarios (
  dia integer PRIMARY KEY CHECK (dia BETWEEN 1 AND 7),
  nombre varchar(15) NOT NULL,
  apertura time,
  cierre time,
  CHECK ((apertura IS NULL AND cierre IS NULL) OR
         (apertura IS NOT NULL AND cierre IS NOT NULL AND apertura < cierre))
);
INSERT INTO public.taller_servicios (slug,nombre,categoria,descripcion,precio_centimos,minutos) VALUES
('ajuste-frenos','Ajuste de frenos','Seguridad','Regulamos la tensión y centramos las pastillas. Al recoger la bicicleta puedes comprobar el recorrido de las manetas.',1800,30),
('revision-general','Revisión general','Mantenimiento','Comprobamos ruedas, frenos, transmisión y dirección. Recibes un resumen de los puntos revisados.',3500,60),
('reparar-pinchazo','Reparación de pinchazo','Ruedas','Localizamos la fuga, revisamos la cubierta y sustituimos la cámara. Incluye una cámara estándar.',1200,20),
('centrado-rueda','Centrado de rueda','Ruedas','Ajustamos la tensión de los radios para que la llanta gire alineada.',2400,45),
('ajuste-cambios','Ajuste de cambios','Mantenimiento','Alineamos el cambio y ajustamos el cable para que la cadena pase de una marcha a otra.',1600,30),
('revision-luces','Revisión de luces','Seguridad','Revisamos los anclajes y comprobamos la visibilidad de las luces delantera y trasera.',800,15)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.taller_horarios (dia,nombre,apertura,cierre) VALUES
(1,'Lunes',NULL,NULL),(2,'Martes','16:00','19:00'),(3,'Miércoles','16:00','19:00'),(4,'Jueves','16:00','19:00'),(5,'Viernes','16:00','19:00'),(6,'Sábado','10:00','13:00'),(7,'Domingo',NULL,NULL)
ON CONFLICT (dia) DO NOTHING;
ALTER TABLE public.taller_servicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taller_horarios ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.taller_servicios, public.taller_horarios FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.taller_servicios, public.taller_horarios TO anon, authenticated;
DROP POLICY IF EXISTS taller_servicios_lectura ON public.taller_servicios;
CREATE POLICY taller_servicios_lectura ON public.taller_servicios FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS taller_horarios_lectura ON public.taller_horarios;
CREATE POLICY taller_horarios_lectura ON public.taller_horarios FOR SELECT TO anon, authenticated USING (true);
COMMIT;
