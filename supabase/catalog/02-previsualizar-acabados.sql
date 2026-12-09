-- Solo lectura. Ejecutar en el SQL Editor antes de actualizar el catálogo.
-- Muestra las familias Bambu Lab reconocidas y cuántos perfiles conservan el acabado vacío.
with mapping(variant_key, finish, default_color) as (values
  ('cf','cf',null::text), ('gf','gf',null::text), ('wood','wood',null::text),
  ('marble','marble','#000000'), ('sparkle','sparkle','#C0C0C0'),
  ('galaxy','galaxy',null), ('silk+','silk',null), ('silk multi-color','silk',null),
  ('metal','metal',null), ('glow','glow',null)
)
select f.brand, f.material, f.variant, m.finish as acabado_propuesto,
       count(*) as perfiles,
       count(*) filter (where cardinality(f.finishes)=0 and f."finishColor" is null) as pendientes,
       count(*) filter (where cardinality(f.finishes)>0 or f."finishColor" is not null) as ya_configurados
from public.sp_filaments f
join mapping m on lower(trim(f.variant))=m.variant_key
where lower(trim(f.brand))='bambu lab'
group by f.brand,f.material,f.variant,m.finish
order by f.material,f.variant;
