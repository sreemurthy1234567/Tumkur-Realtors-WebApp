import { BrandMark } from '../BrandMark.tsx';
import type { PublicRoute, SiteContent } from '../../types/index.ts';

interface PublicFooterProps {
  onNavigate: (route: PublicRoute) => void;
  siteContent: SiteContent;
}

export function PublicFooter({ onNavigate, siteContent }: PublicFooterProps) {
  return (
    <footer className="w-full bg-[#0B0D11] text-[#A6A8B2] border-t border-white/10 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <BrandMark className="w-9 h-9 shrink-0" />
              <div className="flex flex-col">
                <span className="font-display font-bold tracking-tight text-lg text-white">
                  Tumkur Realtors
                </span>
                <span className="text-xs text-[#E3A362]">
                  {siteContent.heroTagline}
                </span>
              </div>
            </div>
            <p className="text-sm text-white/65 max-w-md leading-relaxed">
              Direct ownership verification, revenue trace investigation, and transparent land advisory across Tumakuru district.
            </p>
          </div>

          <div className="md:col-span-4 flex flex-col gap-2 text-sm">
            <span className="text-xs uppercase tracking-widest text-white/45 font-semibold">
              Headquarters & Direct Desk
            </span>
            <p className="text-white/85">{siteContent.officeAddress}</p>
            <p className="text-white/85 tabular-nums">
              Phone:{' '}
              <a
                href={`tel:${siteContent.phoneDisplay.replace(/\s+/g, '')}`}
                className="text-white font-semibold underline decoration-[#F37A1F] underline-offset-4"
              >
                {siteContent.phoneDisplay}
              </a>
            </p>
            <p className="text-white/75">{siteContent.email}</p>
          </div>

          <div className="md:col-span-3 flex flex-col gap-2 text-sm">
            <span className="text-xs uppercase tracking-widest text-white/45 font-semibold">
              Portfolios
            </span>
            <button
              type="button"
              onClick={() => onNavigate('agricultural')}
              className="text-left text-white/75 hover:text-white transition-colors"
            >
              Agricultural Lands & Plantations
            </button>
            <button
              type="button"
              onClick={() => onNavigate('residential-industrial')}
              className="text-left text-white/75 hover:text-white transition-colors"
            >
              Residential & KIADB Industrial
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sell')}
              className="text-left text-white/75 hover:text-white transition-colors"
            >
              Seller Advisory Desk
            </button>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
          <span>© 2026 Tumkur Realtors. All rights reserved.</span>
          <span className="italic text-white/75">"{siteContent.kannadaMotto}"</span>
        </div>
      </div>
    </footer>
  );
}
