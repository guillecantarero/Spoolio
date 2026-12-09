-- Actualización incremental del catálogo Bambu Lab importado.
-- Ejecutar solo después de revisar 02-previsualizar-acabados.sql.
-- No borra perfiles, colores, bobinas, NFC ni historial.
-- Conserva los acabados configurados manualmente y los filamentos de otras marcas.
begin;
with mapping(variant_key, finish, default_color) as (values
  ('cf','cf',null::text), ('gf','gf',null::text), ('wood','wood',null::text),
  ('marble','marble','#000000'), ('sparkle','sparkle','#C0C0C0'),
  ('galaxy','galaxy',null), ('silk+','silk',null), ('silk multi-color','silk',null),
  ('metal','metal',null), ('glow','glow',null)
), changed as (
  update public.sp_filaments f
  set finishes=array[m.finish], "finishColor"=m.default_color
  from mapping m
  where lower(trim(f.brand))='bambu lab'
    and lower(trim(f.variant))=m.variant_key
    and cardinality(f.finishes)=0
    and f."finishColor" is null
  returning f.material,f.variant,m.finish
)
select finish as acabado_asignado, count(*) as perfiles_actualizados
from changed group by finish order by finish;
commit;
