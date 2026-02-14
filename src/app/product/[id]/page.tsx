'use client';

import { useEffect, useState, use } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Minus, Plus, ChevronLeft, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useNotification } from '@/context/NotificationContext';

export default function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [product, setProduct] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [meters, setMeters] = useState(0);
    const [user, setUser] = useState<any>(null);
    const [activeImage, setActiveImage] = useState(0);
    const [showLightbox, setShowLightbox] = useState(false);
    const { addToCart } = useCart();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const supabase = createClient();

    useEffect(() => {
        fetchProduct();
        checkUser();
    }, [id]);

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

    const fetchProduct = async () => {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', id)
            .single();

        if (!error) {
            setProduct(data);
            setMeters(data.min_meters || 0);
        }
        setLoading(false);
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!product?.images?.length) return;

            if (e.key === 'ArrowRight') {
                setActiveImage(prev => (prev + 1) % product.images.length);
            } else if (e.key === 'ArrowLeft') {
                setActiveImage(prev => (prev - 1 + product.images.length) % product.images.length);
            } else if (e.key === 'Escape' && showLightbox) {
                setShowLightbox(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [product, showLightbox]);

    const handleMeters = (action: 'add' | 'sub') => {
        const step = product.m_steps || product.jump || 0.1;
        if (action === 'add') {
            setMeters(prev => Math.min(prev + step, product.max_meters || 1000));
        } else {
            setMeters(prev => Math.max(prev - step, product.min_meters || 0));
        }
    };

    const getPrice = () => {
        if (user?.city?.toLowerCase() === 'madrid') {
            return product.price_madrid;
        }
        return product.price_other || product.price_per_meter;
    };

    if (loading) return <div className="container" style={{ padding: '4rem' }}>{t('loading')}...</div>;
    if (!product) return <div className="container" style={{ padding: '4rem' }}>Product not found.</div>;

    const currentPrice = getPrice();

    return (
        <div className="container" style={{ padding: '6rem 1.5rem' }}>
            <Link href="/collections" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '3rem', fontSize: '0.85rem', opacity: 0.5, textTransform: 'uppercase', letterSpacing: '1px' }}>
                <ChevronLeft size={14} /> {t('back_to_collections')}
            </Link>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '5rem' }}>
                <div>
                    <div
                        onClick={() => setShowLightbox(true)}
                        style={{
                            aspectRatio: '1/1',
                            backgroundImage: `url(${product.images?.[activeImage]})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            cursor: 'zoom-in',
                            backgroundColor: '#f9f9f9',
                            border: '1px solid #f0f0f0'
                        }}
                    />
                    {product.images?.length > 1 && (
                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                            {product.images.map((img: string, i: number) => (
                                <div
                                    key={i}
                                    onClick={() => setActiveImage(i)}
                                    style={{
                                        width: '70px',
                                        height: '70px',
                                        backgroundImage: `url(${img})`,
                                        backgroundSize: 'cover',
                                        cursor: 'pointer',
                                        border: activeImage === i ? '1px solid var(--accent)' : '1px solid #eee',
                                        opacity: activeImage === i ? 1 : 0.5,
                                        transition: 'var(--transition)'
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <span style={{ textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 'bold', fontSize: '0.75rem', letterSpacing: '2px' }}>{product.category}</span>
                    <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', margin: '1rem 0', lineHeight: 1.1 }}>{product.name}</h1>
                    <p style={{ opacity: 0.5, marginBottom: '2.5rem', fontSize: '0.85rem', fontWeight: 300 }}>SKU: {product.sku}</p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '3rem', padding: '2rem', border: '1px solid #f0f0f0' }}>
                        <div><span style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase', letterSpacing: '1px' }}>{t('width')}</span><br /><strong style={{ fontSize: '1.1rem' }}>{product.width_mm || product.width} mm</strong></div>
                        <div><span style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase', letterSpacing: '1px' }}>{t('length')}</span><br /><strong style={{ fontSize: '1.1rem' }}>{product.length_mm || product.height} mm</strong></div>
                        <div><span style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase', letterSpacing: '1px' }}>{t('rebate')}</span><br /><strong style={{ fontSize: '1.1rem' }}>{product.rebate_mm || product.depth} mm</strong></div>
                    </div>

                    <p style={{ lineHeight: '1.8', marginBottom: '3rem', fontSize: '1.05rem', fontWeight: 300, opacity: 0.8 }}>{product.description}</p>

                    {product.care_instructions && (
                        <div style={{ marginBottom: '3.5rem' }}>
                            <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '1rem', opacity: 0.6 }}>{t('care_instructions')}</h4>
                            <p style={{ fontSize: '0.95rem', opacity: 0.7, lineHeight: '1.6', fontWeight: 300 }}>{product.care_instructions}</p>
                        </div>
                    )}

                    {user?.is_approved ? (
                        <div style={{ border: '1px solid #1a1a1a', padding: '2.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
                                <div>
                                    <span style={{ fontSize: '0.75rem', opacity: 0.5, display: 'block', textTransform: 'uppercase', marginBottom: '0.5rem' }}>{t('price')}</span>
                                    <span style={{ fontSize: '2rem', fontWeight: 'bold' }}>{currentPrice}€ <span style={{ fontSize: '0.9rem', fontWeight: 'normal', opacity: 0.5 }}>/ {t('meters')}</span></span>
                                </div>
                                <span style={{ color: (product.stock_meters || 600) > 0 ? '#1a1a1a' : 'var(--accent)', fontSize: '0.8rem', opacity: 0.7 }}>
                                    {(product.stock_meters || 600) > 0 ? `${t('in_stock')} (${product.stock_meters || 600}m)` : t('out_of_stock')}
                                </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2.5rem', flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #ddd' }}>
                                    <button onClick={() => handleMeters('sub')} style={{ padding: '1rem', border: 'none', background: 'none', cursor: 'pointer', opacity: 0.6 }}><Minus size={16} /></button>
                                    <div style={{ width: '60px', textAlign: 'center', fontWeight: 'bold', fontSize: '1.1rem' }}>{meters.toFixed(1)}m</div>
                                    <button onClick={() => handleMeters('add')} style={{ padding: '1rem', border: 'none', background: 'none', cursor: 'pointer', opacity: 0.6 }}><Plus size={16} /></button>
                                </div>
                                <div style={{ fontSize: '0.75rem', opacity: 0.5, fontWeight: 300 }}>
                                    {t('steps')}: {product.m_steps || product.jump}m | {t('min')}: {product.min_meters}m
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    addToCart({
                                        id: product.id,
                                        sku: product.sku,
                                        name: product.name,
                                        pricePerMeter: currentPrice,
                                        meters: meters,
                                        image: product.images?.[0]
                                    });
                                    showNotification(t('added_to_cart'), 'success');
                                }}
                                className="btn btn-accent"
                                style={{ width: '100%', padding: '1.5rem' }}
                            >
                                {t('add_to_order')} ({(meters * currentPrice).toFixed(2)}€)
                            </button>
                        </div>
                    ) : (
                        <div style={{ padding: '3rem', backgroundColor: '#f9f9f9', textAlign: 'center', border: '1px solid #f0f0f0' }}>
                            <p style={{ marginBottom: '1.5rem', opacity: 0.6, fontSize: '0.95rem', fontWeight: 300 }}>{t('approved_only_notice') || 'Prices and ordering are available for approved partners only.'}</p>
                            <Link href="/login" className="btn" style={{ fontSize: '0.75rem' }}>{t('login_to_view_prices')}</Link>
                        </div>
                    )}
                </div>
            </div>

            {/* Lightbox Modal */}
            {showLightbox && (
                <div
                    onClick={() => setShowLightbox(false)}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        backgroundColor: 'rgba(0,0,0,0.9)',
                        zIndex: 2000,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        cursor: 'zoom-out'
                    }}
                >
                    <img
                        src={product.images?.[activeImage]}
                        style={{ maxWidth: '90%', maxHeight: '90%', objectFit: 'contain' }}
                        alt={product.name}
                    />
                    <button
                        onClick={(e) => { e.stopPropagation(); setShowLightbox(false); }}
                        style={{
                            position: 'absolute',
                            top: '2rem',
                            right: '2rem',
                            backgroundColor: 'transparent',
                            border: 'none',
                            color: 'white',
                            fontSize: '2rem',
                            cursor: 'pointer'
                        }}
                    >
                        &times;
                    </button>
                </div>
            )}
        </div>
    );
}
