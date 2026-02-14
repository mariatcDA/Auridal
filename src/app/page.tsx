'use client';

import { useLanguage } from '@/context/LanguageContext';
import Link from 'next/link';

export default function Home() {
  const { t } = useLanguage();

  return (
    <div>
      <div>
        <section style={{
          height: '90vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          backgroundImage: 'linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url("https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&q=80&w=2000")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: 'white',
          padding: '0 1.5rem'
        }}>
          <div className="container">
            <h1 className="accent-font" style={{ fontSize: 'clamp(3.5rem, 10vw, 6rem)', marginBottom: '1.5rem', lineHeight: 1.1 }}>
              {t('welcome')}
            </h1>
            <p style={{ fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto 3rem', letterSpacing: '0.5px', opacity: 0.9, fontWeight: 300 }}>
              {t('tagline')}
            </p>
            <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/collections" className="btn btn-accent">
                {t('explore')}
              </Link>
              <Link href="/register" className="btn" style={{ backgroundColor: 'transparent', color: 'white', borderColor: 'white' }}>
                {t('partner')}
              </Link>
            </div>
          </div>
        </section>

        <section style={{ padding: '8rem 0', backgroundColor: '#fff' }}>
          <div className="container">
            <div style={{ textAlign: 'center', marginBottom: '5rem' }}>
              <h2 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', marginBottom: '1rem' }}>{t('services')}</h2>
              <div style={{ width: '60px', height: '2px', backgroundColor: 'var(--accent)', margin: '0 auto' }}></div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '3rem'
            }}>
              {[
                { title: t('spain_portugal'), desc: t('spain_portugal_desc'), link: '/collections' },
                { title: t('professional_only'), desc: t('professional_only_desc'), link: '/register' },
                { title: t('precision_ordering'), desc: t('precision_ordering_desc'), link: '/collections' }
              ].map((service, i) => (
                <Link key={i} href={service.link} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ padding: '2rem', border: '1px solid #f0f0f0', transition: 'var(--transition)', height: '100%', cursor: 'pointer' }} className="service-card">
                    <h3 style={{ marginBottom: '1.5rem', fontSize: '1.4rem', color: '#1a1a1a' }}>{service.title}</h3>
                    <p style={{ fontSize: '0.95rem', opacity: 0.7, fontWeight: 300 }}>
                      {service.desc}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
