'use client';

import { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const router = useRouter();
    const { t } = useLanguage();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        const supabase = createClient();

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) throw error;

            if (data.user) {
                // Check profile
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('is_approved, role, must_change_password')
                    .eq('id', data.user.id)
                    .single();

                if (profile?.must_change_password) {
                    router.push('/change-password');
                    return;
                }

                if (profile?.role === 'admin') {
                    router.push('/admin');
                } else if (profile?.is_approved) {
                    router.push('/collections');
                } else {
                    setMessage(t('pending_approval') || 'Su cuenta está pendiente de aprobación por un administrador.');
                    await supabase.auth.signOut();
                }
            }
        } catch (error: any) {
            setMessage(`Error: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const [isResetMode, setIsResetMode] = useState(false);
    const [resetEmail, setResetEmail] = useState('');

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        const supabase = createClient();

        try {
            // 1. Verify email exists in profiles
            const { data: profile, error: profileErr } = await supabase
                .from('profiles')
                .select('id, email')
                .eq('email', resetEmail)
                .single();

            if (profileErr || !profile) {
                throw new Error(t('email_not_registered'));
            }

            // 2. Call Edge Function to reset and send email
            const { data, error } = await supabase.functions.invoke('password-reset', {
                body: { email: resetEmail }
            });

            if (error) throw error;

            setMessage(t('reset_email_sent'));
            setIsResetMode(false);
        } catch (error: any) {
            setMessage(`Error: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ maxWidth: '400px', padding: '4rem 1rem' }}>
            <h1 className="accent-font" style={{ fontSize: '3rem', marginBottom: '2rem', textAlign: 'center' }}>
                {t('login_header')}
            </h1>

            {!isResetMode ? (
                <form onSubmit={handleLogin} style={{ display: 'grid', gap: '1.5rem' }}>
                    <input
                        type="email" placeholder={t('email')} required
                        value={email} onChange={e => setEmail(e.target.value)}
                        style={inputStyle}
                    />
                    <input
                        type="password" placeholder={t('password')} required
                        value={password} onChange={e => setPassword(e.target.value)}
                        style={inputStyle}
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            padding: '1rem',
                            backgroundColor: 'var(--accent)',
                            color: 'white',
                            border: 'none',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            opacity: loading ? 0.7 : 1
                        }}
                    >
                        {loading ? t('logging_in') : t('login').toUpperCase()}
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsResetMode(true)}
                        style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: '0.85rem' }}
                    >
                        {t('forgot_password')}
                    </button>
                </form>
            ) : (
                <form onSubmit={handleResetPassword} style={{ display: 'grid', gap: '1.5rem' }}>
                    <p style={{ fontSize: '0.9rem', opacity: 0.7, textAlign: 'center' }}>
                        {t('reset_instructions')}
                    </p>
                    <input
                        type="email" placeholder={t('email')} required
                        value={resetEmail} onChange={e => setResetEmail(e.target.value)}
                        style={inputStyle}
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <button
                            type="submit"
                            disabled={loading}
                            style={{ padding: '0.8rem', backgroundColor: 'var(--accent)', color: 'white', border: 'none', fontWeight: 'bold' }}
                        >
                            {t('send')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsResetMode(false)}
                            style={{ padding: '0.8rem', backgroundColor: '#eee', color: '#111', border: 'none' }}
                        >
                            {t('cancel')}
                        </button>
                    </div>
                </form>
            )}

            {message && (
                <p style={{
                    marginTop: '2rem',
                    textAlign: 'center',
                    color: message.startsWith('Error') ? 'red' : 'green',
                    padding: '0.8rem',
                    backgroundColor: '#f9f9f9',
                    borderRadius: '4px'
                }}>
                    {message}
                </p>
            )}

            <p style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.9rem' }}>
                {t('dont_have_account')} <Link href="/register" style={{ color: 'var(--accent)' }}>{t('register')}</Link>
            </p>
        </div>
    );
}

const inputStyle = {
    padding: '0.8rem',
    border: '1px solid #ddd',
    fontFamily: 'inherit',
    fontSize: '1rem'
};
