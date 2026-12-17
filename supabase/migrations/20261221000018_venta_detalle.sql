-- =====================================================================
-- 0018 · Detalle de una venta (para la página "Venta N°" y el instructivo)
--
-- El código para dejar lista cada tarjeta ahora se crea al hacer el
-- instructivo de la venta (con admin_nuevo_codigo, que ya existe). Esta
-- función solo LEE: datos del cliente, productos y tarjetas asignadas.
-- Nunca devuelve el hash del código, solo si la tarjeta ya tiene dueño.
-- =====================================================================

create function public.admin_venta(p_order_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  perform private.exigir_admin();

  select * into v_order from public.orders where id = p_order_id;
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_order.id,
    'numero', v_order.numero,
    'created_at', v_order.created_at,
    'estado', v_order.estado,
    'canal', v_order.canal,
    'nombre', v_order.nombre,
    'email', v_order.email,
    'telefono', v_order.telefono,
    'region', v_order.region,
    'comuna', v_order.comuna,
    'direccion', v_order.direccion,
    'notas', v_order.notas_envio,
    'subtotal_clp', v_order.subtotal_clp,
    'envio_clp', v_order.envio_clp,
    'total_clp', v_order.total_clp,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', oi.id,
               'producto', p.nombre,
               'tipo', p.tipo,
               'precio_clp', oi.precio_unitario_clp,
               'tag_id', t.id,
               'slug', t.slug,
               'tag_estado', t.estado,
               'plan', t.plan,
               'lista', t.owner_id is not null
             ) order by oi.created_at, oi.id)
        from public.order_items oi
        join public.products p on p.id = oi.product_id
        left join public.tags t on t.id = oi.tag_id
       where oi.order_id = v_order.id
    ), '[]'::jsonb)
  );
end;
$$;

comment on function public.admin_venta(uuid) is
  'Admin: una venta con sus productos y tarjetas asignadas. Sin hashes de códigos.';

revoke all on function public.admin_venta(uuid) from public, anon;
grant execute on function public.admin_venta(uuid) to authenticated;
