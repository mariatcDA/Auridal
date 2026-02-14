'use client';

import { useEffect, useState, Suspense } from 'react';
import { createClient } from '@/utils/supabase/client';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { useSearchParams } from 'next/navigation';

function CollectionsContent() {
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const { t } = useLanguage();
    const searchParams = useSearchParams();
    const searchQuery = searchParams.get('search');
    const supabase = createClient();

    useEffect(() => {
        fetchProducts();
        checkUser();
    }, [searchQuery]);

    const checkUser = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('is_approved, city')
                .eq('id', user.id)
                .single();
            setUser({ ...user, is_approved: profile?.is_approved, city: profile?.city });
        }
    };

    const fetchProducts = async () => {
        setLoading(true);
        let query = supabase.from('products').select('*');

        if (searchQuery) {
            query = query.or(`name.ilike.%${searchQuery}%,sku.ilike.%${searchQuery}%`);
        }

        const { data, error } = await query;

        if (!error) setProducts(data);
        setLoading(false);
    };

    const getPrice = (product: any) => {
        if (user?.city?.toLowerCase() === 'madrid') {
            return product.price_madrid;
        }
        return product.price_other || product.price_per_meter;
    };

    if (loading) return <div className="container" style={{ padding: '8rem 1.5rem', textAlign: 'center' }}>{t('loading')}...</div>;

    return (
        <div className="container" style={{ padding: '6rem 1.5rem' }}>
            <div style={{ marginBottom: '5rem' }}>
                <h1 style={{ fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', marginBottom: '1.5rem', lineHeight: 1.1 }}>
                    {searchQuery ? `${t('search_results_for')}: "${searchQuery}"` : t('our_collections')}
                </h1>
                <p style={{ opacity: 0.6, maxWidth: '600px', fontSize: '1.05rem', fontWeight: 300 }}>
                    {searchQuery ? `${products.length} ${t('available')}` : t('collections_desc')}
                </p>
                <div style={{ width: '40px', height: '1px', backgroundColor: 'var(--accent)', marginTop: '2rem' }}></div>
            </div>

            {products.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '6rem 0' }}>
                    <p style={{ fontSize: '1.2rem', opacity: 0.5, fontWeight: 300 }}>{t('no_results_found')}</p>
                    {searchQuery && (
                        <Link href="/collections" className="btn" style={{ marginTop: '2rem' }}>
                            {t('back_to_collections')}
                        </Link>
                    )}
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: '2.5rem'
                }}>
                    {products.map(product => (
                        <Link key={product.id} href={`/product/${product.id}`} style={{
                            display: 'block',
                            transition: 'var(--transition)',
                            backgroundColor: '#fff',
                            border: '1px solid #f0f0f0'
                        }}
                            onMouseEnter={e => {
                                e.currentTarget.style.borderColor = '#ddd';
                                e.currentTarget.style.transform = 'translateY(-5px)';
                            }}
                            onMouseLeave={e => {
                                e.currentTarget.style.borderColor = '#f0f0f0';
                                e.currentTarget.style.transform = 'none';
                            }}
                        >
                            <div style={{
                                height: '350px',
                                backgroundImage: `url(${product.images?.[0]})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                backgroundColor: '#f9f9f9'
                            }} />
                            <div style={{ padding: '2rem' }}>
                                <span style={{ fontSize: '0.7rem', color: 'var(--accent)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '2px', display: 'block', marginBottom: '0.8rem' }}>
                                    {product.category}
                                </span>
                                <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', color: '#1a1a1a' }}>{product.name}</h3>
                                <p style={{ fontSize: '0.85rem', opacity: 0.5, marginBottom: '1.5rem', fontWeight: 300 }}>SKU: {product.sku}</p>

                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    borderTop: '1px solid #f0f0f0',
                                    paddingTop: '1.5rem'
                                }}>
                                    {user?.is_approved ? (
                                        <span style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{getPrice(product)}€ / {t('meters')}</span>
                                    ) : (
                                        <span style={{ fontSize: '0.8rem', color: '#888', fontStyle: 'italic', fontWeight: 300 }}>{t('login_to_view_prices')}</span>
                                    )}
                                    <span style={{ fontSize: '0.85rem', opacity: 0.6, fontWeight: 300 }}>{product.width_mm || product.width}x{product.height_mm || product.height} mm</span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function Collections() {
    return (
        <Suspense fallback={<div className="container" style={{ padding: '8rem', textAlign: 'center' }}>Cargando...</div>}>
            <CollectionsContent />
        </Suspense>
    );
}
