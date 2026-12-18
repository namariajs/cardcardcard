import { Sparkles } from 'lucide-react';

export default function Hero() {
  return (
    <div className="hero">
      <div className="hero-inner">
        <span className="eyebrow"><Sparkles className="ic" aria-hidden="true" /> Yewonie CEGs</span>
        <p>Controle de vendas e CEGs para a comunidade da Ana. Status das CEGs, pagamentos, claims e envios.</p>
        <div className="hero-socials">
          <a
            className="hero-social-link"
            href="https://twitter.com/y_ewonie"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M23.95 4.57a10 10 0 0 1-2.82.77 4.96 4.96 0 0 0 2.16-2.72c-.95.56-2 .97-3.12 1.19a4.92 4.92 0 0 0-8.38 4.48A13.94 13.94 0 0 1 1.64 3.16a4.82 4.82 0 0 0-.67 2.48c0 1.7.87 3.2 2.19 4.09a4.9 4.9 0 0 1-2.23-.61v.06a4.92 4.92 0 0 0 3.95 4.83 4.94 4.94 0 0 1-2.22.08 4.93 4.93 0 0 0 4.6 3.42 9.87 9.87 0 0 1-6.1 2.1c-.4 0-.79-.02-1.17-.07a13.94 13.94 0 0 0 7.55 2.21c9.06 0 14.01-7.5 14.01-14.01 0-.21 0-.42-.02-.63a10 10 0 0 0 2.46-2.55Z" />
            </svg>
            Twitter
          </a>
          <a
            className="hero-social-link"
            href="https://instagram.com/y.ewonie"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
            </svg>
            Instagram
          </a>
        </div>
      </div>
    </div>
  );
}
