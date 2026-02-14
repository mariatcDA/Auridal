'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { useNotification } from '@/context/NotificationContext';

export default function AdminDashboard() {
    const [users, setUsers] = useState<any[]>([]);
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const supabase = createClient();
    const router = useRouter();
    const { t } = useLanguage();
    const { showNotification } = useNotification();

    const getFunctionErrorMessage = async (error: any) => {
        const defaultMessage = error?.message || t('error_occurred');
        const response = error?.context;

        if (!response || typeof response.text !== 'function') {
            return defaultMessage;
        }

        try {
            const rawText = await response.text();
            if (!rawText) return defaultMessage;

            try {
                const parsed = JSON.parse(rawText);
                return parsed?.error || parsed?.detail || rawText;
            } catch {
                return rawText;
            }
        } catch {
            return defaultMessage;
        }
    };

    useEffect(() => {
        initializeDashboard();
    }, []);

    const initializeDashboard = async () => {
        setLoading(true);
        const isAdmin = await checkAdmin();
        if (!isAdmin) {
            setLoading(false);
            return;
        }

        await Promise.all([fetchPendingUsers(), fetchAllOrders()]);
        setLoading(false);
    };

    const checkAdmin = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            router.push('/login');
            return false;
        }
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (profile?.role !== 'admin') {
            router.push('/');
            return false;
        }

        return true;
    };

    const fetchPendingUsers = async () => {
        const { data, error } = await supabase
            .from('access_requests')
            .select('*')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (!error) setUsers(data || []);
    };

    const fetchAllOrders = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const accessToken = session?.access_token;

        if (!accessToken) {
            showNotification(t('orders_admin_fetch_error'), 'error');
            setOrders([]);
            return;
        }

        const { data, error } = await supabase.functions.invoke('manage-orders', {
            body: {
                action: 'list',
                accessToken,
            },
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (error || data?.error) {
            const backendMessage = data?.error || (error ? await getFunctionErrorMessage(error) : undefined);
            showNotification(backendMessage ? `${t('orders_admin_fetch_error')} (${backendMessage})` : t('orders_admin_fetch_error'), 'error');
            setOrders([]);
            return;
        }

        setOrders(data?.orders || []);
    };

    const updateOrderStatus = async (orderId: string, status: string) => {
        const { data: { session } } = await supabase.auth.getSession();
        const accessToken = session?.access_token;

        if (!accessToken) {
            showNotification(t('error_occurred'), 'error');
            return;
        }

        const { data, error } = await supabase.functions.invoke('manage-orders', {
            body: {
                action: 'update_status',
                orderId,
                status,
                accessToken,
            },
            headers: {
                Authorization: `Bearer ${accessToken}`,
            }
        });

        if (error) {
            const backendMessage = await getFunctionErrorMessage(error);
            showNotification(`${t('error_occurred')}: ${backendMessage}`, 'error');
            return;
        }

        if (data?.emailWarning) {
            showNotification(data.emailWarning, 'info');
        } else {
            showNotification(t('order_status_updated'), 'success');
        }
        fetchAllOrders();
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

    const approveUser = async (id: string) => {
        setLoading(true);
        try {
            // Call the newly deployed Edge Function
            const { data, error } = await supabase.functions.invoke('approve-user', {
                body: { requestId: id }
            });

            if (error) throw error;

            setUsers(users.filter(u => u.id !== id));
            showNotification(t('user_approved_success'), 'success');
        } catch (error: any) {
            showNotification(`${t('error_occurred')}: ${error.message}`, 'error');
        } finally {
            await Promise.all([fetchPendingUsers(), fetchAllOrders()]);
            setLoading(false);
        }
    };

    const rejectUser = async (id: string) => {
        const { error } = await supabase
            .from('access_requests')
            .update({ status: 'rejected' })
            .eq('id', id);

        if (!error) {
            setUsers(users.filter(u => u.id !== id));
            showNotification(t('user_rejected_success'), 'info');
        }
    };

    if (loading) return <div className="container" style={{ padding: '4rem' }}>{t('loading_dashboard')}</div>;

    return (
        <div className="container" style={{ padding: '4rem 1rem' }}>
            <h1 style={{ marginBottom: '2rem' }}>{t('admin_dashboard_title')}</h1>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '2rem', borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
                {t('pending_registration_requests')} ({users.length})
            </h2>

            {users.length === 0 ? (
                <p>{t('no_pending_requests')}</p>
            ) : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                    {users.map(user => (
                        <div key={user.id} style={{
                            padding: '1.5rem',
                            border: '1px solid #eee',
                            borderRadius: '8px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            backgroundColor: '#fff'
                        }}>
                            <div>
                                <h3 style={{ margin: 0 }}>{user.full_name}</h3>
                                <p style={{ margin: '0.2rem 0', opacity: 0.7 }}>{user.email} | {user.company_name}</p>
                                <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>{t('tax_id_label')}: {user.tax_id} | {t('location_label')}: {user.city}, {user.country}</p>
                            </div>
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button
                                    onClick={() => approveUser(user.id)}
                                    style={{
                                        padding: '0.5rem 1.5rem',
                                        backgroundColor: 'green',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {t('approve')}
                                </button>
                                <button
                                    onClick={() => rejectUser(user.id)}
                                    style={{
                                        padding: '0.5rem 1.5rem',
                                        backgroundColor: '#eee',
                                        color: '#333',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {t('reject')}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <h2 style={{ fontSize: '1.2rem', margin: '3rem 0 2rem', borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
                {t('customer_orders_title')} ({orders.length})
            </h2>

            {orders.length === 0 ? (
                <p>{t('no_customer_orders')}</p>
            ) : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                    {orders.map((order) => (
                        <div
                            key={order.id}
                            style={{
                                padding: '1.5rem',
                                border: '1px solid #eee',
                                borderRadius: '8px',
                                backgroundColor: '#fff'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                                <div>
                                    <h3 style={{ margin: 0 }}>{order.profiles?.full_name || '-'}</h3>
                                    <p style={{ margin: '0.3rem 0', opacity: 0.7 }}>{order.profiles?.email || '-'}</p>
                                    <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.6 }}>{t('order_id_label')}: {order.id.slice(0, 8)} | {new Date(order.created_at).toLocaleDateString()}</p>
                                </div>
                                <div style={{ minWidth: '220px' }}>
                                    <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.4rem', opacity: 0.7 }}>{t('order_status_label')}</label>
                                    <select
                                        value={order.status}
                                        onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                                        style={{ width: '100%', padding: '0.6rem', border: '1px solid #ddd', borderRadius: '4px' }}
                                    >
                                        <option value="pending">{t('status_pending')}</option>
                                        <option value="accepted">{t('status_accepted')}</option>
                                        <option value="shipped">{t('status_shipped')}</option>
                                        <option value="delivered">{t('status_delivered')}</option>
                                        <option value="cancelled">{t('status_cancelled')}</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ marginTop: '1rem', display: 'grid', gap: '0.5rem' }}>
                                {order.order_items?.map((item: any) => (
                                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', opacity: 0.85 }}>
                                        <span>{item.products?.name || '-'} ({item.meters}m)</span>
                                        <span>{(Number(item.meters) * Number(item.price_at_order)).toFixed(2)}€</span>
                                    </div>
                                ))}
                            </div>

                            <div style={{ marginTop: '1rem', borderTop: '1px solid #eee', paddingTop: '0.8rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                                <span>{t('total_label')}</span>
                                <span>{Number(order.total_amount).toFixed(2)}€ ({getStatusLabel(order.status)})</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
