'use client';

import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { ayniSoruVarMi } from '@/lib/storage';
import {
  SINIF_SEVIYELERI,
  type BankaSorusu,
  type ZorlukSeviyesi,
} from '@/lib/types';

export interface SoruFormVerisi {
  soru: string;
  secenekler: [string, string, string, string];
  dogruCevap: string;
  aciklama: string;
  zorluk: ZorlukSeviyesi;
  belgedekiYeri: string;
  konuEtiketi: string;
  sinifSeviyesi: string;
}

interface SoruFormModalProps {
  acik: boolean;
  baslik: string;
  baslangicVerisi?: BankaSorusu | null;
  mevcutBanka: BankaSorusu[];
  mevcutKonular: string[];
  onKapat: () => void;
  onKaydet: (veri: SoruFormVerisi, duzenlenenId?: string) => void;
}

export default function SoruFormModal({
  acik,
  baslik,
  baslangicVerisi,
  mevcutBanka,
  mevcutKonular,
  onKapat,
  onKaydet,
}: SoruFormModalProps) {
  const baslangicDogruIndeks = baslangicVerisi
    ? Math.max(
        0,
        baslangicVerisi.secenekler.findIndex(
          (s) => s === baslangicVerisi.dogruCevap
        )
      )
    : 0;

  const [soru, setSoru] = useState(baslangicVerisi?.soru ?? '');
  const [secenekler, setSecenekler] = useState<[string, string, string, string]>(
    baslangicVerisi
      ? ([...baslangicVerisi.secenekler] as [string, string, string, string])
      : ['', '', '', '']
  );
  const [dogruIndeks, setDogruIndeks] = useState<number>(baslangicDogruIndeks);
  const [aciklama, setAciklama] = useState(baslangicVerisi?.aciklama ?? '');
  const [zorluk, setZorluk] = useState<ZorlukSeviyesi>(
    baslangicVerisi?.zorluk ?? 'orta'
  );
  const [belgedekiYeri, setBelgedekiYeri] = useState(
    baslangicVerisi?.belgedekiYeri ?? 'Öğretmen eklemesi'
  );
  const [konuEtiketi, setKonuEtiketi] = useState(
    baslangicVerisi?.konuEtiketi ?? ''
  );
  const [sinifSeviyesi, setSinifSeviyesi] = useState<string>(
    baslangicVerisi?.sinifSeviyesi ?? SINIF_SEVIYELERI[2]
  );
  const [hata, setHata] = useState<string | null>(null);
  const [tekrarOnayi, setTekrarOnayi] = useState(false);

  if (!acik) return null;

  const eslesenTekrar = ayniSoruVarMi(
    mevcutBanka,
    soru,
    baslangicVerisi?.id
  );

  const secenekDegistir = (indeks: number, deger: string) => {
    const guncel = [...secenekler] as [string, string, string, string];
    guncel[indeks] = deger;
    setSecenekler(guncel);
  };

  const formuGonder = (e: React.FormEvent) => {
    e.preventDefault();
    setHata(null);

    const temizSoru = soru.trim();
    const temizSecenekler = secenekler.map((s) => s.trim()) as [
      string,
      string,
      string,
      string,
    ];
    const temizAciklama = aciklama.trim();
    const temizYer = belgedekiYeri.trim();
    const temizKonu = konuEtiketi.trim();

    if (!temizSoru) {
      setHata('Soru metni zorunludur.');
      return;
    }
    if (temizSecenekler.some((s) => !s)) {
      setHata('Dört seçeneğin tamamı doldurulmalıdır.');
      return;
    }
    if (new Set(temizSecenekler.map((s) => s.toLocaleLowerCase('tr-TR'))).size < 4) {
      setHata('Seçenekler birbirinden farklı olmalıdır.');
      return;
    }
    if (!temizAciklama) {
      setHata('Açıklama alanı zorunludur.');
      return;
    }
    if (!temizYer) {
      setHata('Belgedeki yeri veya kaynak bilgisi zorunludur.');
      return;
    }
    if (!temizKonu) {
      setHata('Konu etiketi zorunludur.');
      return;
    }

    if (eslesenTekrar && !tekrarOnayi) {
      setTekrarOnayi(true);
      return;
    }

    onKaydet(
      {
        soru: temizSoru,
        secenekler: temizSecenekler,
        dogruCevap: temizSecenekler[dogruIndeks],
        aciklama: temizAciklama,
        zorluk,
        belgedekiYeri: temizYer,
        konuEtiketi: temizKonu,
        sinifSeviyesi,
      },
      baslangicVerisi?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="soru-modal-baslik"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl my-8">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="soru-modal-baslik" className="text-lg font-semibold text-slate-900">
            {baslik}
          </h2>
          <button
            type="button"
            onClick={onKapat}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={formuGonder} className="space-y-5 p-6">
          {hata && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{hata}</span>
            </div>
          )}

          {eslesenTekrar && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-medium">
                  Uyarı: Aynı soru metni bankada zaten kayıtlı ({eslesenTekrar.id}).
                </p>
                <p className="mt-1 text-xs text-amber-800">
                  {tekrarOnayi
                    ? 'Tekrar kaydetmek için tekrar "Kaydet" düğmesine basabilirsiniz.'
                    : 'Yinelenen soru eklememek için soru metnini değiştirebilirsiniz.'}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-konu"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Konu Etiketi
              </label>
              <input
                id="modal-konu"
                type="text"
                list="mevcut-konu-listesi"
                value={konuEtiketi}
                onChange={(e) => setKonuEtiketi(e.target.value)}
                placeholder="Örn: 7. sınıf Fen, Kuvvet ve Enerji"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
              <datalist id="mevcut-konu-listesi">
                {mevcutKonular.map((k) => (
                  <option key={k} value={k} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="modal-sinif"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Sınıf Seviyesi
              </label>
              <select
                id="modal-sinif"
                value={sinifSeviyesi}
                onChange={(e) => setSinifSeviyesi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {SINIF_SEVIYELERI.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-soru"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Soru Metni
            </label>
            <textarea
              id="modal-soru"
              rows={2}
              value={soru}
              onChange={(e) => {
                setSoru(e.target.value);
                setTekrarOnayi(false);
              }}
              placeholder="Soruyu açık ve net biçimde yazın..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Seçenekler (Doğru olanı işaretleyin)
            </span>
            <div className="space-y-2.5">
              {(['A', 'B', 'C', 'D'] as const).map((harf, idx) => (
                <div key={harf} className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="modal-dogru-cevap"
                    id={`modal-secenek-radio-${harf}`}
                    checked={dogruIndeks === idx}
                    onChange={() => setDogruIndeks(idx)}
                    aria-label={`${harf} seçeneğini doğru cevap yap`}
                    className="h-4 w-4 accent-blue-700 cursor-pointer"
                  />
                  <span className="w-6 text-xs font-mono font-semibold text-slate-500">
                    {harf})
                  </span>
                  <input
                    type="text"
                    value={secenekler[idx]}
                    onChange={(e) => secenekDegistir(idx, e.target.value)}
                    placeholder={`${harf} seçeneği`}
                    className={`flex-1 rounded-lg border px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 ${
                      dogruIndeks === idx
                        ? 'border-emerald-400 bg-emerald-50/40'
                        : 'border-slate-300 bg-white'
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-aciklama"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Açıklama (Tek Cümle)
            </label>
            <input
              id="modal-aciklama"
              type="text"
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              placeholder="Doğru cevabın gerekçesini kısaca yazın..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-zorluk"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Zorluk
              </label>
              <select
                id="modal-zorluk"
                value={zorluk}
                onChange={(e) => setZorluk(e.target.value as ZorlukSeviyesi)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                <option value="kolay">Kolay</option>
                <option value="orta">Orta</option>
                <option value="zor">Zor</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="modal-yer"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Belgedeki Yeri / Kaynak
              </label>
              <input
                id="modal-yer"
                type="text"
                value={belgedekiYeri}
                onChange={(e) => setBelgedekiYeri(e.target.value)}
                placeholder="Örn: Sayfa 4 veya Öğretmen eklemesi"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onKapat}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              İptal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
            >
              {eslesenTekrar && tekrarOnayi
                ? 'Yine de Kaydet'
                : baslangicVerisi
                  ? 'Değişiklikleri Kaydet'
                  : 'Bankaya Ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
