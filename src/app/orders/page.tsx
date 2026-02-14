'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Package, Clock, CheckCircle, Truck } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function OrderTracking() {
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const supabase = createClient();
    const { t } = useLanguage();

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            setLoading(false);
            return;
        }

        const { data, error } = await supabase
            .from('orders')
            .select('*, order_items(*, products(name))')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (!error) setOrders(data);
        setLoading(false);
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'pending': return <Clock size={20} color="orange" />;
            case 'accepted': return <CheckCircle size={20} color="green" />;
            case 'shipped':
            case 'delivered': return <Truck size={20} color="blue" />;
            default: return <Package size={20} />;
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'pending': return t('status_pending');
            case 'accepted': return t('status_accepted');
            case 'shipped': return t('status_shipped');
            case 'delivered': return t('status_delivered');
            case 'cancelled': return t('status_cancelled');
            default: return status;
        }
    };

    if (loading) return <div className="container" style={{ padding: '4rem' }}>{t('loading_orders')}</div>;

    return (
        <div className="container" style={{ padding: '4rem 1rem' }}>
            <h1 className="accent-font" style={{ fontSize: '3rem', marginBottom: '3rem' }}>{t('your_orders')}</h1>

            {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem', opacity: 0.5 }}>
                    <Package size={48} style={{ marginBottom: '1rem' }} />
                    <p>{t('no_orders_yet')}</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gap: '2rem' }}>
                    {orders.map(order => (
                        <div key={order.id} style={{
                            border: '1px solid #eee',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            backgroundColor: '#fff'
                        }}>
                            <div style={{ padding: '1.5rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', backgroundColor: '#f9f9f9' }}>
                                <div>
                                    <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>{t('order_id_label')}: {order.id.slice(0, 8)}</span>
                                    <p style={{ margin: '0.2rem 0', fontWeight: 'bold' }}>{new Date(order.created_at).toLocaleDateString()}</p>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    {getStatusIcon(order.status)}
                                    <span style={{ textTransform: 'uppercase', fontWeight: 'bold', fontSize: '0.9rem' }}>{getStatusLabel(order.status)}</span>
                                </div>
                            </div>

                            <div style={{ padding: '1.5rem' }}>
                                {order.order_items.map((item: any) => (
                                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                        <span>{item.products.name} ({item.meters}m)</span>
                                        <span>{(item.meters * item.price_at_order).toFixed(2)}€</span>
                                    </div>
                                ))}
                                <div style={{ borderTop: '1px solid #eee', paddingTop: '1rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                                    <span>{t('total_label')}</span>
                                    <span>{order.total_amount.toFixed(2)}€</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
