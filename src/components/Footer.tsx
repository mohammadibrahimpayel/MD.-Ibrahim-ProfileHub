import { SlidersHorizontal } from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  lang: Language;
  data: PortfolioData;
  onOpenSettings: () => void;
}

export function Footer({ lang, data, onOpenSettings }: FooterProps) {
  return (
    <footer className="border-t border-[#E3DDD1] bg-[#FFFFFF] pb-24 pt-9 sm:py-10 dark:border-[#1E232E] dark:bg-[#07090D]">
      <div className="studio-container flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <BrandLogo
          title={data.profile.brandTitle[lang]}
          subtitle={data.profile.presentAddress[lang]}
          size="sm"
          showWordmark
        />

        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B6F7A] sm:justify-end dark:text-[#989CA8]">
          <p>
            © {new Date().getFullYear()} {data.profile.name[lang]}.{' '}
            {lang === 'bn' ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All rights reserved.'}
          </p>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6F7A] transition-colors hover:text-[#9E7322] dark:text-[#989CA8] dark:hover:text-[#E5C158]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            {lang === 'bn' ? 'অপশন ও সেটিংস' : 'Options & Settings'}
          </button>
        </div>
      </div>
    </footer>
  );
}
