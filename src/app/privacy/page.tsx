'use client';

import { useLanguage } from '@/context/LanguageContext';

export default function Privacy() {
    const { t } = useLanguage();

    return (
        <div className="container" style={{ padding: '6rem 1rem', maxWidth: '800px' }}>
            <h1 className="accent-font" style={{ fontSize: '4rem', marginBottom: '3rem' }}>{t('privacy_policy_title')}</h1>

            <div style={{ lineHeight: '1.8', opacity: 0.8 }}>
                <p style={{ marginBottom: '2rem' }}>
                    {t('privacy_intro')}
                </p>

                <h2 style={{ fontSize: '1.5rem', margin: '2rem 0 1rem', color: 'var(--accent)' }}>{t('privacy_sec1_title')}</h2>
                <p style={{ marginBottom: '2rem' }}>
                    {t('privacy_sec1_desc')}
                </p>

                <h2 style={{ fontSize: '1.5rem', margin: '2rem 0 1rem', color: 'var(--accent)' }}>{t('privacy_sec2_title')}</h2>
                <p style={{ marginBottom: '2rem' }}>
                    {t('privacy_sec2_desc')}
                </p>

                <h2 style={{ fontSize: '1.5rem', margin: '2rem 0 1rem', color: 'var(--accent)' }}>{t('privacy_sec3_title')}</h2>
                <p style={{ marginBottom: '2rem' }}>
                    {t('privacy_sec3_desc')}
                </p>

                <h2 style={{ fontSize: '1.5rem', margin: '2rem 0 1rem', color: 'var(--accent)' }}>{t('privacy_sec4_title')}</h2>
                <p style={{ marginBottom: '4rem' }}>
                    {t('privacy_sec4_desc')}
                </p>

                <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '4rem 0' }} />

                <h1 id="terms" className="accent-font" style={{ fontSize: '3rem', marginBottom: '2rem' }}>{t('terms_of_sale')}</h1>

                <h2 style={{ fontSize: '1.5rem', margin: '2rem 0 1rem', color: 'var(--accent)' }}>{t('terms_sec1_title')}</h2>
                <p style={{ marginBottom: '2rem' }}>
                    {t('terms_sec1_desc')}
                </p>
            </div>
        </div>
    );
}
