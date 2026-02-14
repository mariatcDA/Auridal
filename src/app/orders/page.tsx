'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Package, Clock, CheckCircle, Truck, Search, RotateCcw, MessageSquare, Send, ShoppingCart, XCircle, CalendarDays } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { useNotification } from '@/context/NotificationContext';
import { useRouter } from 'next/navigation';

export default function OrderTracking() {
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState<'all' | 'active' | 'completed'>('all');
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [yearFilter, setYearFilter] = useState('');
    const [claimOpenFor, setClaimOpenFor] = useState<string | null>(null);
    const [claimMessage, setClaimMessage] = useState('');
    const [submittingClaim, setSubmittingClaim] = useState(false);
    const calendarPanelRef = useRef<HTMLDivElement | null>(null);
    const supabase = createClient();
    const { t } = useLanguage();
    const { addToCart } = useCart();
    const { showNotification } = useNotification();
    const router = useRouter();

    useEffect(() => {
        fetchOrders();
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (!calendarPanelRef.current) return;
            if (!calendarPanelRef.current.contains(event.target as Node)) {
                setIsCalendarOpen(false);
            }
        };

        if (isCalendarOpen) {
            window.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            window.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isCalendarOpen]);

    const fetchOrders = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            setLoading(false);
            return;
        }

        const { data, error } = await supabase
            .from('orders')
            .select('*, order_items(*, products(id, name, sku, images))')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (!error) setOrders(data);
        setLoading(false);
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'pending': return <Clock size={20} color="orange" />;
            case 'accepted': return <CheckCircle size={20} color="green" />;
            case 'shipped': return <Truck size={20} color="blue" />;
            case 'delivered': return <CheckCircle size={20} color="#0f766e" />;
            case 'cancelled': return <XCircle size={20} color="#b91c1c" />;
            default: return <Package size={20} />;
        }
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'pending':
                return {
                    backgroundColor: 'rgba(245, 158, 11, 0.14)',
                    borderColor: 'rgba(245, 158, 11, 0.35)',
                    color: '#b45309'
                };
            case 'accepted':
                return {
                    backgroundColor: 'rgba(16, 185, 129, 0.14)',
                    borderColor: 'rgba(16, 185, 129, 0.35)',
                    color: '#047857'
                };
            case 'shipped':
                return {
                    backgroundColor: 'rgba(59, 130, 246, 0.14)',
                    borderColor: 'rgba(59, 130, 246, 0.35)',
                    color: '#1d4ed8'
                };
            case 'delivered':
                return {
                    backgroundColor: 'rgba(20, 184, 166, 0.14)',
                    borderColor: 'rgba(20, 184, 166, 0.35)',
                    color: '#0f766e'
                };
            case 'cancelled':
                return {
                    backgroundColor: 'rgba(239, 68, 68, 0.14)',
                    borderColor: 'rgba(239, 68, 68, 0.35)',
                    color: '#b91c1c'
                };
            default:
                return {
                    backgroundColor: 'rgba(107, 114, 128, 0.14)',
                    borderColor: 'rgba(107, 114, 128, 0.35)',
                    color: '#374151'
                };
        }
    };

    const isCompletedStatus = (status: string) => status === 'delivered' || status === 'cancelled';

    const availableYears = Array.from(
        new Set(orders.map((order) => new Date(order.created_at).getFullYear()))
    ).sort((a, b) => b - a);

    const dateToEndOfDay = (value: string) => new Date(`${value}T23:59:59`);

    const matchesDateFilter = (createdAt: string) => {
        const orderDate = new Date(createdAt);

        if (yearFilter) {
            return orderDate.getFullYear() === Number(yearFilter);
        }

        if (dateFrom && dateTo) {
            return orderDate >= new Date(`${dateFrom}T00:00:00`) && orderDate <= dateToEndOfDay(dateTo);
        }

        if (dateFrom) {
            return orderDate >= new Date(`${dateFrom}T00:00:00`);
        }

        if (dateTo) {
            return orderDate <= dateToEndOfDay(dateTo);
        }

        return true;
    };

    const visibleOrders = orders
        .filter((order) => {
            if (activeTab === 'active') return !isCompletedStatus(order.status);
            if (activeTab === 'completed') return isCompletedStatus(order.status);
            return true;
        })
        .filter((order) => {
            const query = searchTerm.trim().toLowerCase();
            if (!query) return true;

            const orderDate = new Date(order.created_at);
            const formattedDate = `${String(orderDate.getDate()).padStart(2, '0')}/${String(orderDate.getMonth() + 1).padStart(2, '0')}/${orderDate.getFullYear()}`;

            const inOrderId = order.id.toLowerCase().includes(query) || order.id.slice(0, 8).toLowerCase().includes(query);
            const inProducts = (order.order_items || []).some((item: any) => {
                const productName = item.products?.name?.toLowerCase() || '';
                const sku = item.products?.sku?.toLowerCase() || '';
                return productName.includes(query) || sku.includes(query);
            });
            const inDate = formattedDate.includes(query);
            return inOrderId || inProducts || inDate;
        })
        .filter((order) => matchesDateFilter(order.created_at));

    const formatDateInput = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const clearDateFilters = () => {
        setYearFilter('');
        setDateFrom('');
        setDateTo('');
    };

    const reorderSingleItem = (item: any) => {
        addToCart({
            id: item.product_id,
            sku: item.products?.sku || '',
            name: item.products?.name || 'Product',
            pricePerMeter: Number(item.price_at_order),
            meters: Number(item.meters),
            image: item.products?.images?.[0] || ''
        });
        showNotification(t('item_added_again'), 'success');
    };

    const reorderOrder = (order: any) => {
        for (const item of order.order_items || []) {
            reorderSingleItem(item);
        }
        showNotification(t('order_added_again'), 'success');
    };

    const openOrderClaim = (order: any) => {
        const firstItem = order.order_items?.[0];
        if (!firstItem) {
            showNotification(t('error_occurred'), 'error');
            return;
        }
        setClaimOpenFor(firstItem.id);
    };

    const submitClaim = async (orderId: string, item: any) => {
        if (!claimMessage.trim()) {
            showNotification(t('claim_message_required'), 'info');
            return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        const accessToken = session?.access_token;

        if (!accessToken) {
            showNotification(t('login_required_order'), 'error');
            return;
        }

        setSubmittingClaim(true);
        const { data, error } = await supabase.functions.invoke('submit-claim', {
            body: {
                orderId,
                itemId: item.id,
                productId: item.product_id,
                productName: item.products?.name || '',
                sku: item.products?.sku || '',
                complaint: claimMessage.trim(),
                accessToken,
            },
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        setSubmittingClaim(false);

        if (error || data?.error) {
            showNotification(`${t('error_occurred')}: ${error?.message || data?.error}`, 'error');
            return;
        }

        if (data?.emailWarning) {
            showNotification(data.emailWarning, 'info');
        } else {
            showNotification(t('claim_sent_success'), 'success');
        }

        setClaimMessage('');
        setClaimOpenFor(null);
    };

    const handleCalendarClick = () => {
        setIsCalendarOpen((prev) => !prev);
    };

    if (loading) return <div className="container" style={{ padding: '4rem' }}>{t('loading_orders')}</div>;

    return (
        <div className="container" style={{ padding: '4rem 1rem' }}>
            <h1 className="accent-font" style={{ fontSize: '3rem', marginBottom: '3rem' }}>{t('your_orders')}</h1>

            <div style={{ display: 'grid', gap: '1rem', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
                    <button className="btn" onClick={() => setActiveTab('all')} style={{ fontSize: '0.72rem', opacity: activeTab === 'all' ? 1 : 0.6 }}>{t('orders_tab_all')}</button>
                    <button className="btn" onClick={() => setActiveTab('active')} style={{ fontSize: '0.72rem', opacity: activeTab === 'active' ? 1 : 0.6 }}>{t('orders_tab_active')}</button>
                    <button className="btn" onClick={() => setActiveTab('completed')} style={{ fontSize: '0.72rem', opacity: activeTab === 'completed' ? 1 : 0.6 }}>{t('orders_tab_completed')}</button>
                </div>

                <div ref={calendarPanelRef} style={{ border: '1px solid #eee', position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Search size={16} style={{ opacity: 0.5, position: 'absolute', left: '0.9rem' }} />
                    <input
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder={t('orders_search_placeholder')}
                        style={{ border: 'none', outline: 'none', flex: 1, fontSize: '0.95rem', background: 'transparent', padding: '0.8rem 2.4rem 0.8rem 2.5rem', width: '100%' }}
                    />
                    <button
                        type="button"
                        onClick={handleCalendarClick}
                        title={t('orders_date_search_placeholder')}
                        aria-label={t('orders_date_search_placeholder')}
                        style={{
                            position: 'absolute',
                            right: '0.6rem',
                            width: '26px',
                            height: '26px',
                            border: 'none',
                            background: 'transparent',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            opacity: 0.6
                        }}
                    >
                        <CalendarDays size={16} />
                    </button>

                    {isCalendarOpen && (
                        <div style={{
                            position: 'absolute',
                            top: 'calc(100% + 0.5rem)',
                            right: 0,
                            width: '320px',
                            background: '#fff',
                            border: '1px solid #e9e9e9',
                            boxShadow: '0 12px 24px rgba(0,0,0,0.08)',
                            padding: '0.9rem',
                            zIndex: 30,
                            display: 'grid',
                            gap: '0.75rem'
                        }}>
                            <div style={{ display: 'grid', gap: '0.35rem' }}>
                                <label style={{ fontSize: '0.75rem', opacity: 0.7 }}>Desde</label>
                                <input
                                    type="date"
                                    value={dateFrom}
                                    onChange={(event) => {
                                        setYearFilter('');
                                        setDateFrom(event.target.value);
                                    }}
                                    style={{ border: '1px solid #ddd', padding: '0.45rem' }}
                                />
                            </div>

                            <div style={{ display: 'grid', gap: '0.35rem' }}>
                                <label style={{ fontSize: '0.75rem', opacity: 0.7 }}>Hasta</label>
                                <input
                                    type="date"
                                    value={dateTo}
                                    onChange={(event) => {
                                        setYearFilter('');
                                        setDateTo(event.target.value);
                                    }}
                                    style={{ border: '1px solid #ddd', padding: '0.45rem' }}
                                />
                            </div>

                            <div style={{ display: 'grid', gap: '0.35rem' }}>
                                <label style={{ fontSize: '0.75rem', opacity: 0.7 }}>Año completo</label>
                                <select
                                    value={yearFilter}
                                    onChange={(event) => {
                                        setYearFilter(event.target.value);
                                        if (event.target.value) {
                                            setDateFrom('');
                                            setDateTo('');
                                        }
                                    }}
                                    style={{ border: '1px solid #ddd', padding: '0.45rem' }}
                                >
                                    <option value="">Seleccionar año</option>
                                    {availableYears.map((year) => (
                                        <option key={year} value={String(year)}>{year}</option>
                                    ))}
                                </select>
                            </div>

                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                                <button className="btn" onClick={clearDateFilters} style={{ fontSize: '0.67rem', padding: '0.4rem 0.8rem' }}>Limpiar</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem', opacity: 0.5 }}>
                    <Package size={48} style={{ marginBottom: '1rem' }} />
                    <p>{t('no_orders_yet')}</p>
                </div>
            ) : visibleOrders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', opacity: 0.6 }}>
                    <p>{t('orders_no_results')}</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gap: '2rem' }}>
                    {visibleOrders.map(order => (
                        <div key={order.id} style={{
                            border: '1px solid #eee',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            backgroundColor: '#fff'
                        }}>
                            <div style={{ padding: '1.5rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', backgroundColor: '#f9f9f9', gap: '1rem' }}>
                                <div>
                                    <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>{t('order_id_label')}: {order.id.slice(0, 8)}</span>
                                    <p style={{ margin: '0.2rem 0', fontWeight: 'bold' }}>{new Date(order.created_at).toLocaleDateString()}</p>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: '0.42rem',
                                        borderRadius: '999px',
                                        border: `1px solid ${getStatusStyles(order.status).borderColor}`,
                                        backgroundColor: getStatusStyles(order.status).backgroundColor,
                                        color: getStatusStyles(order.status).color
                                    }} title={t('order_status_label')} aria-label={t('order_status_label')}>
                                        {getStatusIcon(order.status)}
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                        <button
                                            onClick={() => reorderOrder(order)}
                                            title={t('reorder_order')}
                                            aria-label={t('reorder_order')}
                                            style={{ width: '34px', height: '34px', borderRadius: '999px', border: '1px solid #ddd', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                        >
                                            <RotateCcw size={14} />
                                        </button>

                                        <button
                                            onClick={() => router.push('/cart')}
                                            title={t('go_to_cart')}
                                            aria-label={t('go_to_cart')}
                                            style={{ width: '34px', height: '34px', borderRadius: '999px', border: '1px solid #ddd', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                        >
                                            <ShoppingCart size={14} />
                                        </button>

                                        <button
                                            onClick={() => openOrderClaim(order)}
                                            title={t('submit_claim')}
                                            aria-label={t('submit_claim')}
                                            style={{ width: '34px', height: '34px', borderRadius: '999px', border: '1px solid #ddd', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                        >
                                            <MessageSquare size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div style={{ padding: '1.5rem' }}>
                                {order.order_items.map((item: any) => (
                                    <div key={item.id} style={{ marginBottom: '1rem', borderBottom: '1px dashed #eee', paddingBottom: '1rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.7rem' }}>
                                            <span>{item.products.name} ({item.meters}m)</span>
                                            <span>{(item.meters * item.price_at_order).toFixed(2)}€</span>
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                                            <button
                                                onClick={() => reorderSingleItem(item)}
                                                title={t('reorder_item')}
                                                aria-label={t('reorder_item')}
                                                style={{ width: '32px', height: '32px', borderRadius: '999px', border: '1px solid #ddd', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                            >
                                                <RotateCcw size={13} />
                                            </button>

                                            <button
                                                onClick={() => setClaimOpenFor(claimOpenFor === item.id ? null : item.id)}
                                                title={t('submit_claim')}
                                                aria-label={t('submit_claim')}
                                                style={{ width: '32px', height: '32px', borderRadius: '999px', border: '1px solid #ddd', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                            >
                                                <MessageSquare size={13} />
                                            </button>
                                        </div>

                                        {claimOpenFor === item.id && (
                                            <div style={{ marginTop: '0.8rem', display: 'grid', gap: '0.7rem' }}>
                                                <textarea
                                                    value={claimMessage}
                                                    onChange={(event) => setClaimMessage(event.target.value)}
                                                    placeholder={t('claim_placeholder')}
                                                    rows={3}
                                                    style={{ border: '1px solid #ddd', padding: '0.7rem', resize: 'vertical' }}
                                                />
                                                <button
                                                    onClick={() => submitClaim(order.id, item)}
                                                    disabled={submittingClaim}
                                                    className="btn btn-accent"
                                                    style={{ width: 'fit-content', fontSize: '0.72rem', opacity: submittingClaim ? 0.7 : 1 }}
                                                >
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                                                        <Send size={12} /> {submittingClaim ? t('sending_claim') : t('send_claim')}
                                                    </span>
                                                </button>
                                            </div>
                                        )}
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
