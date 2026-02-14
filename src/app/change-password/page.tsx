'use client';

import { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { sha256 } from '@/utils/crypto';

export default function ChangePassword() {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const router = useRouter();
    const { t } = useLanguage();

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setMessage(t('passwords_mismatch'));
            return;
        }

        setLoading(true);
        const supabase = createClient();

        try {
            // 1. Update auth.users password
            const { error: authError } = await supabase.auth.updateUser({
                password: password
            });

            if (authError) throw authError;

            // 2. Update profiles password_hash and reset flag
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const hash = await sha256(password);
                const { error: profileError } = await supabase
                    .from('profiles')
                    .update({
                        password_hash: hash,
                        must_change_password: false
                    })
                    .eq('id', user.id);

                if (profileError) throw profileError;
            }

            setMessage(t('password_updated_success'));
            setTimeout(() => {
                router.push('/collections');
            }, 2000);
        } catch (error: any) {
            setMessage(`Error: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ maxWidth: '400px', padding: '4rem 1rem' }}>
            <h1 className="accent-font" style={{ fontSize: '2.5rem', marginBottom: '1rem', textAlign: 'center' }}>
                {t('change_password_title')}
            </h1>
            <p style={{ textAlign: 'center', marginBottom: '2rem', opacity: 0.7 }}>
                {t('change_password_desc')}
            </p>

            <form onSubmit={handleUpdate} style={{ display: 'grid', gap: '1.5rem' }}>
                <input
                    type="password" placeholder={t('new_password')} required
                    value={password} onChange={e => setPassword(e.target.value)}
                    style={inputStyle}
                />
                <input
                    type="password" placeholder={t('confirm_password')} required
                    value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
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
                    {loading ? t('updating') : t('update_and_continue')}
                </button>
            </form>

            {message && (
                <p style={{
                    marginTop: '2rem',
                    textAlign: 'center',
                    color: message.startsWith('Error') ? 'red' : 'green',
                    padding: '1rem',
                    backgroundColor: '#f0f0f0',
                    borderRadius: '4px'
                }}>
                    {message}
                </p>
            )}
        </div>
    );
}

const inputStyle = {
    padding: '0.8rem',
    border: '1px solid #ddd',
    fontFamily: 'inherit',
    fontSize: '1rem'
};
