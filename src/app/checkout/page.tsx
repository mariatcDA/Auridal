'use client';

import { useCart } from '@/context/CartContext';
import { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useNotification } from '@/context/NotificationContext';

export default function Checkout() {
    const { cart, total, clearCart } = useCart();
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const router = useRouter();
    const { t, language } = useLanguage();
    const { showNotification } = useNotification();
    const supabase = createClient();

    const handlePlaceOrder = async () => {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            showNotification(t('login_required_order'), 'info');
            router.push('/login');
            setLoading(false);
            return;
        }

        try {
            const { data: { session } } = await supabase.auth.getSession();
            const accessToken = session?.access_token;

            // 1. Create Order
            const { data: order, error: orderError } = await supabase
                .from('orders')
                .insert({
                    user_id: user.id,
                    total_amount: total,
                    status: 'pending'
                })
                .select()
                .single();

            if (orderError) throw orderError;

            // 2. Create Order Items
            const orderItems = cart.map(item => ({
                order_id: order.id,
                product_id: item.id,
                meters: item.meters,
                price_at_order: item.pricePerMeter
            }));

            const { error: itemsError } = await supabase
                .from('order_items')
                .insert(orderItems);

            if (itemsError) throw itemsError;

            // 3. Generate PDF and send confirmation emails to admins + user
            const { data: notifyData, error: notifyError } = await supabase.functions.invoke('send-order-confirmation', {
                body: {
                    orderId: order.id,
                    language
                },
                headers: accessToken ? {
                    Authorization: `Bearer ${accessToken}`,
                } : undefined,
            });

            if (notifyError) {
                showNotification(t('order_email_failed'), 'error');
            } else if (notifyData?.emailWarning) {
                showNotification(notifyData.emailWarning, 'info');
            }

            setSuccess(true);
            clearCart();
        } catch (error: any) {
            showNotification(`${t('error_placing_order')}: ${error.message}`, 'error');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="container" style={{ padding: '10rem 1rem', textAlign: 'center' }}>
                <CheckCircle2 size={80} color="green" style={{ marginBottom: '2rem', display: 'inline-block' }} />
                <h1 style={{ marginBottom: '1rem' }}>{t('order_received')}</h1>
                <p style={{ opacity: 0.7, maxWidth: '500px', margin: '0 auto 2rem' }}>
                    {t('order_received_desc')}
                </p>
                <button onClick={() => router.push('/collections')} style={{
                    padding: '1rem 2rem',
                    backgroundColor: 'var(--foreground)',
                    color: 'white',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                }}>
                    {t('back_to_shop')}
                </button>
            </div>
        );
    }

    return (
        <div className="container" style={{ padding: '4rem 1rem', maxWidth: '800px' }}>
            <h1 className="accent-font" style={{ fontSize: '3rem', marginBottom: '3rem' }}>{t('complete_order')}</h1>

            <div style={{ backgroundColor: '#f9f9f9', padding: '2rem', borderRadius: '8px' }}>
                <h2 style={{ fontSize: '1.2rem', marginBottom: '1.5rem' }}>{t('final_review')}</h2>
                <div style={{ display: 'grid', gap: '1rem', marginBottom: '2rem' }}>
                    {cart.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>
                            <span>{item.name} ({item.meters}m)</span>
                            <strong>{(item.meters * item.pricePerMeter).toFixed(2)}€</strong>
                        </div>
                    ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.5rem', fontWeight: 'bold' }}>
                    <span>{t('total_to_confirm')}</span>
                    <span>{total.toFixed(2)}€</span>
                </div>

                <button
                    onClick={handlePlaceOrder}
                    disabled={loading || cart.length === 0}
                    style={{
                        width: '100%',
                        padding: '1.5rem',
                        backgroundColor: 'var(--accent)',
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '1.2rem',
                        border: 'none',
                        borderRadius: '4px',
                        marginTop: '3rem',
                        cursor: 'pointer',
                        opacity: loading ? 0.7 : 1
                    }}
                >
                    {loading ? t('processing') : t('confirm_send_order')}
                </button>
                <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.85rem', opacity: 0.6 }}>
                    {t('terms_agreement')}
                </p>
            </div>
        </div>
    );
}
