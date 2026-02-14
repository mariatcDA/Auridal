'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function AdminDashboard() {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const supabase = createClient();
    const router = useRouter();

    useEffect(() => {
        checkAdmin();
        fetchPendingUsers();
    }, []);

    const checkAdmin = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            router.push('/login');
            return;
        }
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (profile?.role !== 'admin') {
            router.push('/');
        }
    };

    const fetchPendingUsers = async () => {
        const { data, error } = await supabase
            .from('access_requests')
            .select('*')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (!error) setUsers(data);
        setLoading(false);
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
            alert('Usuario aprobado con éxito. El usuario recibirá un email con sus credenciales.');
        } catch (error: any) {
            alert(`Error: ${error.message}`);
        } finally {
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
        }
    };

    if (loading) return <div className="container" style={{ padding: '4rem' }}>Loading dashboard...</div>;

    return (
        <div className="container" style={{ padding: '4rem 1rem' }}>
            <h1 style={{ marginBottom: '2rem' }}>Administrator Dashboard</h1>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '2rem', borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
                Pending Registration Requests ({users.length})
            </h2>

            {users.length === 0 ? (
                <p>No pending requests at the moment.</p>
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
                                <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Tax ID: {user.tax_id} | Location: {user.city}, {user.country}</p>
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
                                    APPROVE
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
                                    REJECT
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
