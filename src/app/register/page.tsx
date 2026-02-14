'use client';

import { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useLanguage } from '@/context/LanguageContext';

export default function Register() {
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        companyName: '',
        taxId: '',
        address: '',
        city: '',
        country: 'Spain',
        password: ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const { t } = useLanguage();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        const supabase = createClient();

        try {
            // Insert into access_requests instead of signing up
            const { error: requestError } = await supabase.from('access_requests').insert({
                full_name: formData.fullName,
                email: formData.email,
                company_name: formData.companyName,
                tax_id: formData.taxId,
                address: formData.address,
                city: formData.city,
                country: formData.country,
                status: 'pending'
            });

            if (requestError) throw requestError;

            // Notify Admin via Edge Function
            await supabase.functions.invoke('notify-admin', {
                body: { requestData: formData }
            });

            setMessage(t('success_request') || 'Solicitud enviada correctamente. Un administrador revisará su solicitud.');
            setFormData({
                fullName: '',
                email: '',
                companyName: '',
                taxId: '',
                address: '',
                city: '',
                country: 'Spain',
                password: ''
            });
        } catch (error: any) {
            setMessage(`Error: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ maxWidth: '600px', padding: '4rem 1rem' }}>
            <h1 className="accent-font" style={{ fontSize: '3rem', marginBottom: '1rem', textAlign: 'center' }}>
                {t('join_auridal')}
            </h1>
            <p style={{ textAlign: 'center', marginBottom: '3rem', opacity: 0.7 }}>
                {t('register_desc')}
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.5rem' }}>
                <input
                    type="text" placeholder={t('full_name')} required
                    value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                    style={inputStyle}
                />
                <input
                    type="email" placeholder={t('email')} required
                    value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })}
                    style={inputStyle}
                />
                <input
                    type="text" placeholder={t('company_name')} required
                    value={formData.companyName} onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                    style={inputStyle}
                />
                <input
                    type="text" placeholder={t('tax_id')} required
                    value={formData.taxId} onChange={e => setFormData({ ...formData, taxId: e.target.value })}
                    style={inputStyle}
                />
                <input
                    type="text" placeholder={t('address')} required
                    value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })}
                    style={inputStyle}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <input
                        type="text" placeholder={t('city_label')} required
                        value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })}
                        style={inputStyle}
                    />
                    <select
                        value={formData.country} onChange={e => setFormData({ ...formData, country: e.target.value })}
                        style={inputStyle}
                    >
                        <option value="Spain">Spain</option>
                        <option value="Portugal">Portugal</option>
                    </select>
                </div>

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
                    {loading ? t('sending') : t('request_access')}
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
