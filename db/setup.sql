CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES public.categories(id),
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    image_url TEXT NOT NULL,
    stock INTEGER NOT NULL CHECK (stock >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    address TEXT,
    postal_code TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id),
    customer_name TEXT NOT NULL,
    email TEXT NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    status TEXT NOT NULL DEFAULT 'pending',
    delivery_address TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    city TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id),
    product_id UUID NOT NULL REFERENCES public.products(id),
    product_name TEXT NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS products_category_id_idx
    ON public.products(category_id);
CREATE INDEX IF NOT EXISTS orders_user_id_idx
    ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS order_items_order_id_idx
    ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS order_items_product_id_idx
    ON public.order_items(product_id);

CREATE OR REPLACE FUNCTION public.create_profile_for_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.create_profile_for_new_user();

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Categories are publicly readable" ON public.categories;
CREATE POLICY "Categories are publicly readable"
    ON public.categories FOR SELECT
    TO anon, authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Products are publicly readable" ON public.products;
CREATE POLICY "Products are publicly readable"
    ON public.products FOR SELECT
    TO anon, authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Customers can read their own profile" ON public.profiles;
CREATE POLICY "Customers can read their own profile"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Customers can update their own profile" ON public.profiles;
CREATE POLICY "Customers can update their own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (id = (SELECT auth.uid()))
    WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Customers can read their own orders" ON public.orders;
CREATE POLICY "Customers can read their own orders"
    ON public.orders FOR SELECT
    TO authenticated
    USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Customers can read their own order items" ON public.order_items;
CREATE POLICY "Customers can read their own order items"
    ON public.order_items FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.orders
            WHERE public.orders.id = order_items.order_id
              AND public.orders.user_id = (SELECT auth.uid())
        )
    );

INSERT INTO public.categories (id, name, description)
VALUES
    ('10000000-0000-4000-8000-000000000001', 'Floral', 'Soft, fresh floral scents.'),
    ('10000000-0000-4000-8000-000000000002', 'Woody', 'Warm scents inspired by wood and nature.'),
    ('10000000-0000-4000-8000-000000000003', 'Sweet', 'Comforting scents with sweet notes.')
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description;

INSERT INTO public.products
    (id, category_id, name, description, price, image_url, stock, is_active)
VALUES
    ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rose Garden', 'A gentle rose scent with fresh green notes.', 24.00, 'https://placehold.co/600x600?text=Rose+Garden', 30, TRUE),
    ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Lavender Fields', 'Calming lavender with a clean herbal finish.', 22.00, 'https://placehold.co/600x600?text=Lavender+Fields', 25, TRUE),
    ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Jasmine Dawn', 'Delicate jasmine balanced with soft citrus.', 26.00, 'https://placehold.co/600x600?text=Jasmine+Dawn', 20, TRUE),
    ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 'Cedarwood', 'Grounding cedarwood with a smooth, earthy aroma.', 25.00, 'https://placehold.co/600x600?text=Cedarwood', 24, TRUE),
    ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'Amber & Oak', 'Rich amber blended with dry oak and spice.', 28.00, 'https://placehold.co/600x600?text=Amber+and+Oak', 18, TRUE),
    ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', 'Forest Walk', 'Fresh pine and moss evoke a quiet woodland.', 23.00, 'https://placehold.co/600x600?text=Forest+Walk', 22, TRUE),
    ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000003', 'Vanilla Cream', 'Creamy vanilla with a soft, cozy sweetness.', 21.00, 'https://placehold.co/600x600?text=Vanilla+Cream', 28, TRUE),
    ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000003', 'Honeyed Fig', 'Ripe fig and golden honey create a mellow scent.', 27.00, 'https://placehold.co/600x600?text=Honeyed+Fig', 16, TRUE)
ON CONFLICT (id) DO UPDATE
SET category_id = EXCLUDED.category_id,
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    image_url = EXCLUDED.image_url,
    stock = EXCLUDED.stock,
    is_active = EXCLUDED.is_active;
