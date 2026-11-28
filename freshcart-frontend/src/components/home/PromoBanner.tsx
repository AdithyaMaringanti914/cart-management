import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface PromoBannerProps {
  title: string;
  subtitle: string;
  badge: string;
  ctaText: string;
  imageUrl: string;
  bgColor?: string;
  onCtaClick?: () => void;
}

export const PromoBanner: React.FC<PromoBannerProps> = ({
  title,
  subtitle,
  badge,
  ctaText,
  imageUrl,
  bgColor = 'bg-gradient-to-r from-emerald-900 to-primary-dark',
  onCtaClick,
}) => {
  return (
    <div className={`rounded-3xl ${bgColor} text-white p-6 md:p-8 my-8 shadow-xl relative overflow-hidden border border-white/10`}>
      <div className="relative z-10 max-w-xl space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-primary-accent text-xs font-black uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          {badge}
        </span>
        <h3 className="text-2xl md:text-3xl font-black tracking-tight leading-snug">
          {title}
        </h3>
        <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
          {subtitle}
        </p>
        <div className="pt-2">
          <button
            onClick={onCtaClick}
            className="px-6 py-2.5 bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-extrabold text-xs rounded-xl shadow-md flex items-center gap-2 transition-transform active:scale-95"
          >
            <span>{ctaText}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Decorative background image */}
      <div className="absolute right-0 top-0 bottom-0 w-1/3 md:w-1/2 opacity-25 md:opacity-40 pointer-events-none overflow-hidden">
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-900 via-transparent to-transparent" />
      </div>
    </div>
  );
};
