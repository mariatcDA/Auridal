'use client';

import Link from 'next/link';
import { Mail, Phone, MapPin, Instagram, Facebook } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function Footer() {
    const { t } = useLanguage();
    return (
        <footer style={{
            backgroundColor: 'var(--footer-bg)',
            color: 'var(--footer-text)',
            padding: '4rem 0 2rem',
            marginTop: 'auto'
        }}>
            <div className="container">
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '3rem',
                    marginBottom: '3rem'
                }}>
                    <div>
                        <h3 style={{ marginBottom: '1.5rem', fontWeight: 'bold' }}>AURIDAL</h3>
                        <p style={{ lineHeight: '1.6', opacity: 0.8 }}>
                            {t('footer_desc')}
                        </p>
                    </div>

                    <div>
                        <h4 style={{ marginBottom: '1.5rem' }}>{t('menu')}</h4>
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                            <li style={{ marginBottom: '0.8rem' }}><Link href="/collections">{t('collections')}</Link></li>
                            <li style={{ marginBottom: '0.8rem' }}><Link href="/about">{t('about')}</Link></li>
                            <li style={{ marginBottom: '0.8rem' }}><Link href="/contact">{t('contact')}</Link></li>
                            <li style={{ marginBottom: '0.8rem' }}><Link href="/privacy">{t('privacy_policy')}</Link></li>
                            <li style={{ marginBottom: '0.8rem' }}><Link href="/privacy#terms" style={{ opacity: 0.6, fontSize: '0.85rem' }}>{t('terms_of_sale')}</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h4 style={{ marginBottom: '1.5rem' }}>{t('contact')}</h4>
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                            <li style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '0.8rem' }}>
                                <Mail size={18} /> info@auridal.com
                            </li>
                            <li style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '0.8rem' }}>
                                <Phone size={18} /> +34 918 71 52 07
                            </li>
                            <li style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '0.8rem' }}>
                                <MapPin size={18} /> {t('hq_address')}
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 style={{ marginBottom: '1.5rem' }}>{t('follow_us')}</h4>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <Instagram size={24} style={{ cursor: 'pointer' }} />
                            <Facebook size={24} style={{ cursor: 'pointer' }} />
                        </div>
                    </div>
                </div>

                <div style={{
                    borderTop: '1px solid #333',
                    paddingTop: '2rem',
                    textAlign: 'center',
                    fontSize: '0.9rem',
                    opacity: 0.6
                }}>
                    © {new Date().getFullYear()} AURIDAL. All rights reserved.
                </div>
            </div>
        </footer>
    );
}
