'use client';

import { useLanguage } from '@/context/LanguageContext';

export default function Contact() {
    const { t } = useLanguage();

    return (
        <div className="container" style={{ padding: '6rem 1rem' }}>
            <h1 className="accent-font" style={{ fontSize: '4rem', textAlign: 'center', marginBottom: '1rem' }}>{t('contact_header')}</h1>
            <p style={{ textAlign: 'center', marginBottom: '5rem', opacity: 0.7, maxWidth: '600px', margin: '0 auto 5rem' }}>
                {t('contact_desc')}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '5rem', marginBottom: '5rem' }}>
                <div>
                    <h2 style={{ marginBottom: '2rem' }}>{t('contact_info')}</h2>
                    <div style={{ display: 'grid', gap: '2rem' }}>
                        <div>
                            <h3 style={{ color: 'var(--accent)', marginBottom: '0.5rem' }}>{t('headquarters')}</h3>
                            <p>{t('hq_address')}</p>
                        </div>
                        <div>
                            <h3 style={{ color: 'var(--accent)', marginBottom: '0.5rem' }}>{t('business_hours')}</h3>
                            <p style={{ whiteSpace: 'pre-line' }}>{t('business_hours_desc')}</p>
                        </div>
                        <div>
                            <h3 style={{ color: 'var(--accent)', marginBottom: '0.5rem' }}>{t('email_phone')}</h3>
                            <p>info@auridal.com<br />+34 918 71 52 07</p>
                        </div>
                    </div>
                </div>

                <form style={{ display: 'grid', gap: '1.5rem', backgroundColor: '#f9f9f9', padding: '3rem', borderRadius: '8px' }}>
                    <input type="text" placeholder={t('contact_name')} style={inputStyle} />
                    <input type="email" placeholder={t('email')} style={inputStyle} />
                    <input type="text" placeholder={t('contact_subject')} style={inputStyle} />
                    <textarea placeholder={t('contact_message')} rows={5} style={inputStyle}></textarea>
                    <button style={{
                        padding: '1.2rem',
                        backgroundColor: 'var(--accent)',
                        color: 'white',
                        border: 'none',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                    }}>
                        {t('send_message')}
                    </button>
                </form>
            </div>

            <div style={{ width: '100%', height: '450px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #eee' }}>
                <iframe
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d12165.656828556602!2d-3.44755865546875!3d40.3060134!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xd423e2060000001%3a0xc88df7961b7b7582!2sArganda%20del%20Rey%2C%20Madrid!5e0!3m2!1sen!2ses!4v1700000000000!5m2!1sen!2ses"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={true}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                ></iframe>
            </div>
        </div>
    );
}

const inputStyle = {
    padding: '1rem',
    border: '1px solid #ddd',
    backgroundColor: 'white',
    fontSize: '1rem',
    fontFamily: 'inherit'
};
