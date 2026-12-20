import { resolvePublicAssetUrl } from '../utils/portfolioLogic';

interface BrandLogoProps {
  title?: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  showWordmark?: boolean;
}

export const OFFICIAL_LOGO_IMAGE_URL =
  '/assets/brand/md-ibrahim-emblem.png';

export function BrandMark({
  className = 'h-9 w-9',
  inverted = false,
  imageSrc = OFFICIAL_LOGO_IMAGE_URL,
  imageAlt = '',
  imageClassName,
}: {
  className?: string;
  inverted?: boolean;
  imageSrc?: string;
  imageAlt?: string;
  imageClassName?: string;
}) {
  const isCustomImage = imageSrc !== OFFICIAL_LOGO_IMAGE_URL;
  const resolvedSrc = resolvePublicAssetUrl(imageSrc);

  return (
    <span
      aria-hidden={imageAlt ? undefined : 'true'}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-[0_6px_16px_-6px_rgba(9,9,11,0.45)] ring-1 transition-all duration-200 ${
        isCustomImage ? 'bg-zinc-900' : 'bg-[#070707] p-0.5'
      } ${
        inverted
          ? 'ring-amber-400/45'
          : 'ring-amber-500/30 group-hover:ring-amber-500/60 dark:ring-amber-400/35 dark:group-hover:ring-amber-400/65'
      } ${className}`}
    >
      <img
        src={resolvedSrc}
        alt={imageAlt}
        draggable={false}
        className={
          imageClassName ??
          'h-full w-full rounded-[9px] object-contain select-none'
        }
      />
    </span>
  );
}

export function BrandLogo({
  title = 'Ibrahim ProfileHub',
  subtitle,
  size = 'md',
  inverted = false,
  showWordmark = true,
}: BrandLogoProps) {
  const emblemSize =
    size === 'sm'
      ? 'h-8 w-8'
      : size === 'lg'
        ? 'h-11 w-11 sm:h-12 sm:w-12'
        : 'h-8 w-8 sm:h-10 sm:w-10';

  const dividerHeight =
    size === 'sm' ? 'h-5' : size === 'lg' ? 'h-7 sm:h-8' : 'h-5 sm:h-6';

  const titleSize =
    size === 'sm'
      ? 'text-[12px] sm:text-[13.5px]'
      : size === 'lg'
        ? 'text-[15.5px] sm:text-[17.5px]'
        : 'text-[13px] sm:text-[15px]';

  const trimmedTitle = title.trim() || 'Ibrahim ProfileHub';
  const isProfileHubBrand = /profilehub/i.test(trimmedTitle);
  const profileHubPrefix = isProfileHubBrand
    ? trimmedTitle.replace(/\s*profilehub\s*$/i, '').trim()
    : '';

  return (
    <span className="inline-flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3">
      <BrandMark className={emblemSize} inverted={inverted} />

      {showWordmark && (
        <>
          <span
            aria-hidden="true"
            className={`w-[1.5px] shrink-0 rounded-full bg-gradient-to-b from-[#9E7322] via-[#D4AF37] to-[#9E7322]/30 ${dividerHeight}`}
          />

          <span className="flex min-w-0 flex-col leading-none">
            {isProfileHubBrand && profileHubPrefix ? (
              <span
                className={`font-display flex items-baseline gap-1 whitespace-nowrap font-bold tracking-tight ${titleSize} ${
                  inverted ? 'text-[#F6F3EC]' : 'text-[#111318] dark:text-[#F6F3EC]'
                }`}
              >
                <span>{profileHubPrefix}</span>
                <span className="font-extrabold tracking-[0.015em] text-[#9E7322] dark:text-[#E5C158]">
                  ProfileHub
                </span>
              </span>
            ) : (
              <span
                className={`font-display whitespace-nowrap font-bold tracking-[0.02em] ${titleSize} ${
                  inverted ? 'text-[#F6F3EC]' : 'text-[#111318] dark:text-[#F6F3EC]'
                }`}
              >
                {trimmedTitle}
              </span>
            )}

            {subtitle && (
              <span
                className={`mt-1 text-[10px] font-medium leading-snug tracking-[0.04em] ${
                  inverted
                    ? 'text-zinc-400'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {subtitle}
              </span>
            )}
          </span>
        </>
      )}

      {!showWordmark && title && <span className="sr-only">{title}</span>}
    </span>
  );
}
