export default function BrandLogo({ dark = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl flex items-center justify-center shadow-sm ${
          dark
            ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white'
            : 'bg-gradient-to-br from-navy-900 to-brand-700 text-white'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M5 17L10 6h9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.5 12h7.5" strokeLinecap="round" />
          <circle cx="17.5" cy="16.5" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      </div>
      <div className="leading-none">
        <span
          className={`${textSize} font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-navy-900'
          }`}
        >
          FIN<span className={dark ? 'text-blue-400' : 'text-brand-600'}>NOVA</span>
        </span>
      </div>
    </div>
  );
}
