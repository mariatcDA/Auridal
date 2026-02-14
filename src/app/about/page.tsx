'use client';

import { useLanguage } from '@/context/LanguageContext';

export default function About() {
    const { t } = useLanguage();

    return (
        <div className="container" style={{ padding: '6rem 1.5rem', maxWidth: '900px' }}>
            <h1 className="accent-font" style={{ fontSize: 'clamp(3rem, 8vw, 5rem)', marginBottom: '3.5rem', textAlign: 'center' }}>
                {t('about_title')}
            </h1>

            <div style={{ display: 'grid', gap: '4rem' }}>
                <section>
                    <div style={{
                        height: '400px',
                        backgroundImage: 'url("https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&q=80&w=2000")',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        marginBottom: '3rem',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
                    }} />
                    <p style={{ fontSize: '1.25rem', lineHeight: '1.8', fontWeight: 300, opacity: 0.8, textAlign: 'center', maxWidth: '700px', margin: '0 auto' }}>
                        {t('about_text1')}
                    </p>
                </section>

                <section style={{ backgroundColor: '#f9f9f9', padding: '4rem', textAlign: 'center' }}>
                    <p style={{ fontSize: '1.1rem', lineHeight: '1.8', fontWeight: 300, opacity: 0.7, maxWidth: '600px', margin: '0 auto' }}>
                        {t('about_text2')}
                    </p>
                </section>
            </div>
        </div>
    );
}
