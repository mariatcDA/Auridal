'use client';

import { useCart } from '@/context/CartContext';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export default function Cart() {
    const { cart, removeFromCart, total } = useCart();
    const { t } = useLanguage();

    if (cart.length === 0) {
        return (
            <div className="container" style={{ padding: '6rem 1rem', textAlign: 'center' }}>
                <ShoppingBag size={64} style={{ opacity: 0.2, marginBottom: '2rem' }} />
                <h1 style={{ marginBottom: '1rem' }}>{t('cart_empty')}</h1>
                <p style={{ marginBottom: '2rem', opacity: 0.7 }}>{t('cart_empty_desc')}</p>
                <Link href="/collections" style={{
                    padding: '1rem 2rem',
                    backgroundColor: 'var(--accent)',
                    color: 'white',
                    fontWeight: 'bold'
                }}>
                    {t('explore')}
                </Link>
            </div>
        );
    }

    return (
        <div className="container" style={{ padding: '4rem 1rem' }}>
            <h1 className="accent-font" style={{ fontSize: '3rem', marginBottom: '3rem' }}>{t('your_selection')}</h1>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '4rem', alignItems: 'start' }}>
                <div style={{ display: 'grid', gap: '1.5rem' }}>
                    {cart.map(item => (
                        <div key={item.id} style={{
                            display: 'flex',
                            gap: '2rem',
                            padding: '1.5rem',
                            border: '1px solid #eee',
                            borderRadius: '8px',
                            alignItems: 'center'
                        }}>
                            <div style={{
                                width: '100px',
                                height: '100px',
                                backgroundImage: `url(${item.image})`,
                                backgroundSize: 'cover',
                                borderRadius: '4px'
                            }} />
                            <div style={{ flex: 1 }}>
                                <h3 style={{ margin: 0 }}>{item.name}</h3>
                                <p style={{ opacity: 0.6, fontSize: '0.9rem' }}>SKU: {item.sku}</p>
                                <p style={{ marginTop: '0.5rem' }}><strong>{item.meters.toFixed(1)} {t('meters')}</strong> @ {item.pricePerMeter}€/m</p>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <p style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                                    {(item.meters * item.pricePerMeter).toFixed(2)}€
                                </p>
                                <button
                                    onClick={() => removeFromCart(item.id)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888' }}
                                >
                                    <Trash2 size={20} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <div style={{ padding: '2rem', backgroundColor: '#f9f9f9', borderRadius: '8px', position: 'sticky', top: '100px' }}>
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '2rem' }}>{t('order_summary')}</h2>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                        <span>{t('subtotal')}</span>
                        <span>{total.toFixed(2)}€</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                        <span>{t('shipping')}</span>
                        <span style={{ color: 'green' }}>{t('shipping_desc')}</span>
                    </div>
                    <div style={{
                        borderTop: '1px solid #ddd',
                        marginTop: '2rem',
                        paddingTop: '1.5rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontWeight: 'bold',
                        fontSize: '1.2rem'
                    }}>
                        <span>{t('total_label')}</span>
                        <span>{total.toFixed(2)}€</span>
                    </div>
                    <p style={{ fontSize: '0.8rem', opacity: 0.5, marginTop: '1rem', fontStyle: 'italic' }}>
                        {t('iva_notice')}
                    </p>

                    <Link href="/checkout" style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        width: '100%',
                        padding: '1.2rem',
                        backgroundColor: 'var(--accent)',
                        color: 'white',
                        fontWeight: 'bold',
                        textAlign: 'center',
                        marginTop: '2rem'
                    }}>
                        {t('proceed_to_checkout')} <ArrowRight size={18} />
                    </Link>
                </div>
            </div>
        </div>
    );
}
