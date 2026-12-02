'use client';

import { Plus } from 'lucide-react';
import type { AktifBolum } from '@/lib/types';

interface TopNavProps {
  aktifBolum: AktifBolum;
  onBolumSec: (bolum: AktifBolum) => void;
  onYeniSoruAc: () => void;
  bankaSayisi: number;
  incelemeSayisi: number;
}

const MENU_OGELERI: Array<{ id: AktifBolum; etiket: string }> = [
  { id: 'cikar', etiket: 'Belgeden Soru Çıkar' },
  { id: 'banka', etiket: 'Soru Bankası' },
  { id: 'yedekleme', etiket: 'Yedekleme' },
  { id: 'yarisma', etiket: 'Yarışma (yakında)' },
];

export default function TopNav({
  aktifBolum,
  onBolumSec,
  onYeniSoruAc,
  bankaSayisi,
  incelemeSayisi,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onBolumSec('cikar')}
          className="text-left text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-md"
        >
          Bilgi Yarışması Sistemi
        </button>

        <nav
          aria-label="Ana menü"
          className="hidden md:flex items-center gap-6 overflow-x-auto"
        >
          {MENU_OGELERI.map((oge) => {
            const aktif = aktifBolum === oge.id;
            const yakinda = oge.id === 'yarisma';
            const ekSayi =
              oge.id === 'banka' && bankaSayisi > 0
                ? ` (${bankaSayisi})`
                : oge.id === 'cikar' && incelemeSayisi > 0
                  ? ` (${incelemeSayisi} bekliyor)`
                  : '';

            return (
              <button
                key={oge.id}
                type="button"
                onClick={() => onBolumSec(oge.id)}
                aria-current={aktif ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm ${
                  aktif
                    ? 'text-blue-700'
                    : yakinda
                      ? 'text-slate-400 hover:text-slate-600'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {oge.etiket}
                {ekSayi && (
                  <span className="ml-1 text-xs font-mono tabular-nums text-slate-500">
                    {ekSayi}
                  </span>
                )}
                {aktif && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onYeniSoruAc}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Yeni Soru</span>
          </button>
        </div>
      </div>

      {/* Mobil gezinme satırı */}
      <nav
        aria-label="Mobil menü"
        className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2"
      >
        {MENU_OGELERI.map((oge) => {
          const aktif = aktifBolum === oge.id;
          return (
            <button
              key={oge.id}
              type="button"
              onClick={() => onBolumSec(oge.id)}
              aria-current={aktif ? 'page' : undefined}
              className={`py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                aktif
                  ? 'text-blue-700 underline underline-offset-4'
                  : oge.id === 'yarisma'
                    ? 'text-slate-400'
                    : 'text-slate-600'
              }`}
            >
              {oge.etiket}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
