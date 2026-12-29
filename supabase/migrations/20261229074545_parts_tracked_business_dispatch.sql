-- Supplier-to-business dispatch. No customer address, payment, label or carrier API.
CREATE SCHEMA IF NOT EXISTS parts_dispatch_private;
REVOKE ALL ON SCHEMA parts_dispatch_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA parts_dispatch_private TO authenticated;

CREATE TABLE public.parts_order_dispatches (
  order_id uuid PRIMARY KEY REFERENCES public.parts_orders(id) ON DELETE RESTRICT,
  destination_name text NOT NULL CHECK (length(btrim(destination_name)) > 0),
  address_line text NOT NULL CHECK (length(btrim(address_line)) > 0),
  barangay text,
  city text NOT NULL CHECK (length(btrim(city)) > 0),
  province text NOT NULL CHECK (length(btrim(province)) > 0),
  postal_code text,
  carrier text CHECK (length(carrier) BETWEEN 2 AND 80 AND carrier !~ '[[:cntrl:]]'),
  tracking_number text CHECK (tracking_number ~ '^[A-Za-z0-9][A-Za-z0-9 -]{2,79}$'),
  dispatched_at timestamptz,
  dispatched_by uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  CHECK (
    (dispatched_at IS NULL AND dispatched_by IS NULL AND carrier IS NULL AND tracking_number IS NULL)
    OR (dispatched_at IS NOT NULL AND dispatched_by IS NOT NULL AND carrier IS NOT NULL AND tracking_number IS NOT NULL)
  )
);
ALTER TABLE public.parts_order_dispatches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.parts_order_dispatches FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.parts_order_dispatches TO authenticated;
GRANT SELECT ON public.parts_order_dispatches TO service_role;

CREATE POLICY "dispatch: active participant managers read"
  ON public.parts_order_dispatches FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.parts_orders o
    WHERE o.id = order_id
      AND (
        (public.is_active_associate(o.requester_business_id)
          AND public.has_business_role((select auth.uid()), o.requester_business_id, 'manager'::public.business_staff_role))
        OR (public.is_active_associate(o.supplier_business_id)
          AND public.has_business_role((select auth.uid()), o.supplier_business_id, 'manager'::public.business_staff_role))
      )
  ));

CREATE FUNCTION parts_dispatch_private.snapshot_business_destination()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_location public.business_inventory_locations%ROWTYPE;
BEGIN
  IF NEW.order_kind <> 'purchase' OR NEW.fulfillment_method NOT IN ('courier', 'delivery') THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_location
  FROM public.business_inventory_locations
  WHERE id = NEW.destination_location_id AND business_id = NEW.requester_business_id AND active
    AND location_type IN ('store', 'warehouse', 'repair_shop', 'counter');

  IF NOT FOUND OR nullif(btrim(v_location.address_line), '') IS NULL
    OR nullif(btrim(v_location.city), '') IS NULL
    OR nullif(btrim(v_location.province), '') IS NULL THEN
    RAISE EXCEPTION 'Choose an active receiving business branch with a street address, city and province';
  END IF;

  INSERT INTO public.parts_order_dispatches (
    order_id, destination_name, address_line, barangay, city, province, postal_code
  ) VALUES (
    NEW.id, v_location.name, btrim(v_location.address_line), v_location.barangay,
    btrim(v_location.city), btrim(v_location.province), v_location.postal_code
  );
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION parts_dispatch_private.snapshot_business_destination()
  FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER parts_orders_snapshot_dispatch_destination
  AFTER INSERT ON public.parts_orders FOR EACH ROW
  EXECUTE FUNCTION parts_dispatch_private.snapshot_business_destination();

CREATE FUNCTION parts_dispatch_private.require_offered_dispatch_method()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.parts_order_dispatches d WHERE d.order_id = NEW.order_id
  ) AND NOT EXISTS (
    SELECT 1 FROM public.parts_orders o
    JOIN public.business_inventory_items i
      ON i.id = NEW.inventory_item_id AND i.business_id = o.supplier_business_id
    WHERE o.id = NEW.order_id AND o.fulfillment_method = ANY(i.fulfillment_methods)
  ) THEN
    RAISE EXCEPTION 'Supplier does not offer this dispatch method for the part';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION parts_dispatch_private.require_offered_dispatch_method()
  FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER parts_order_lines_require_offered_dispatch_method
  BEFORE INSERT ON public.parts_order_lines FOR EACH ROW
  EXECUTE FUNCTION parts_dispatch_private.require_offered_dispatch_method();

CREATE FUNCTION parts_dispatch_private.require_tracked_dispatch()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF OLD.status NOT IN ('received', 'cancelled', 'declined')
    AND NEW.destination_location_id IS DISTINCT FROM OLD.destination_location_id
    AND EXISTS (SELECT 1 FROM public.parts_order_dispatches d WHERE d.order_id = OLD.id) THEN
    RAISE EXCEPTION 'The destination cannot change while tracked dispatch is open';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('shipped', 'received', 'partially_received')
    AND EXISTS (SELECT 1 FROM public.parts_order_dispatches d WHERE d.order_id = OLD.id AND d.dispatched_at IS NULL) THEN
    RAISE EXCEPTION 'Record carrier and tracking before shipping or receiving this order';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION parts_dispatch_private.require_tracked_dispatch()
  FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER parts_orders_require_tracked_dispatch
  BEFORE UPDATE OF status, destination_location_id ON public.parts_orders FOR EACH ROW
  EXECUTE FUNCTION parts_dispatch_private.require_tracked_dispatch();

CREATE FUNCTION parts_dispatch_private.dispatch_parts_network_order(
  _order_id uuid, _carrier text, _tracking_number text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_order public.parts_orders%ROWTYPE;
  v_carrier text := btrim(_carrier);
  v_tracking text := btrim(_tracking_number);
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF v_carrier IS NULL OR length(v_carrier) NOT BETWEEN 2 AND 80 OR v_carrier ~ '[[:cntrl:]]'
    OR v_tracking IS NULL OR v_tracking !~ '^[A-Za-z0-9][A-Za-z0-9 -]{2,79}$' THEN
    RAISE EXCEPTION 'Enter a carrier and a valid tracking or waybill number';
  END IF;

  SELECT * INTO v_order FROM public.parts_orders WHERE id = _order_id FOR UPDATE;
  IF NOT FOUND OR NOT public.has_business_role(v_actor, v_order.supplier_business_id, 'manager'::public.business_staff_role)
    THEN RAISE EXCEPTION 'Order not available to this supplier manager'; END IF;
  IF NOT public.is_active_associate(v_order.requester_business_id)
    OR NOT public.is_active_associate(v_order.supplier_business_id) THEN
    RAISE EXCEPTION 'Both businesses require active Associate access to dispatch';
  END IF;
  IF v_order.status <> 'ready' THEN RAISE EXCEPTION 'Order must be ready for dispatch'; END IF;
  IF EXISTS (
    SELECT 1 FROM public.parts_order_lines l
    WHERE l.order_id = _order_id AND (
      l.inventory_item_id IS NULL OR l.accepted_quantity <= 0 OR NOT EXISTS (
        SELECT 1 FROM public.parts_reservations r
        WHERE r.order_line_id = l.id AND r.inventory_item_id = l.inventory_item_id
          AND r.quantity = l.accepted_quantity AND r.released_at IS NULL
          AND r.fulfilled_at IS NULL AND r.expires_at > now()
      )
    )
  ) THEN
    RAISE EXCEPTION 'Stock reservation is missing or expired; review this order before dispatch';
  END IF;

  UPDATE public.parts_order_dispatches
  SET carrier = v_carrier, tracking_number = v_tracking,
      dispatched_at = now(), dispatched_by = v_actor
  WHERE order_id = _order_id AND dispatched_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'No pending tracked dispatch on this order'; END IF;

  -- Reuse the existing stock decrement, reservation release and audit event.
  -- Any error rolls back the tracking update and all stock movements together.
  RETURN public.transition_parts_network_order(_order_id, 'shipped');
END;
$$;
REVOKE ALL ON FUNCTION parts_dispatch_private.dispatch_parts_network_order(uuid,text,text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION parts_dispatch_private.dispatch_parts_network_order(uuid,text,text)
  TO authenticated;

CREATE FUNCTION public.dispatch_parts_network_order(
  _order_id uuid, _carrier text, _tracking_number text
) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
  SELECT parts_dispatch_private.dispatch_parts_network_order(_order_id, _carrier, _tracking_number);
$$;
REVOKE ALL ON FUNCTION public.dispatch_parts_network_order(uuid,text,text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.dispatch_parts_network_order(uuid,text,text) TO authenticated;
