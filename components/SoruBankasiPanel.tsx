'use client';

import { Fragment, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ZORLUK_ETIKETLERI,
  type BankaSorusu,
  type ZorlukSeviyesi,
} from '@/lib/types';

interface SoruBankasiPanelProps {
  banka: BankaSorusu[];
  yuklendi: boolean;
  onYeniSoruAc: () => void;
  onDuzenle: (soru: BankaSorusu) => void;
  onSil: (id: string) => void;
  onBelgeyeGit: () => void;
}

export default function SoruBankasiPanel({
  banka,
  yuklendi,
  onYeniSoruAc,
  onDuzenle,
  onSil,
  onBelgeyeGit,
}: SoruBankasiPanelProps) {
  const [arama, setArama] = useState('');
  const [seciliKonu, setSeciliKonu] = useState<string>('tumu');
  const [seciliZorluk, setSeciliZorluk] = useState<'tumu' | ZorlukSeviyesi>('tumu');
  const [acikSatirId, setAcikSatirId] = useState<string | null>(null);
  const [silOnayId, setSilOnayId] = useState<string | null>(null);

  const konular = useMemo(() => {
    const set = new Set<string>();
    for (const s of banka) {
      if (s.konuEtiketi.trim()) {
        set.add(s.konuEtiketi.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr-TR'));
  }, [banka]);

  const suzulenSorular = useMemo(() => {
    const aranan = arama.trim().toLocaleLowerCase('tr-TR');
    return banka.filter((s) => {
      if (seciliKonu !== 'tumu' && s.konuEtiketi !== seciliKonu) {
        return false;
      }
      if (seciliZorluk !== 'tumu' && s.zorluk !== seciliZorluk) {
        return false;
      }
      if (!aranan) return true;
      const metinler = [
        s.id,
        s.soru,
        s.konuEtiketi,
        s.sinifSeviyesi,
        s.dogruCevap,
        s.belgedekiYeri,
        s.aciklama,
        ...s.secenekler,
      ];
      return metinler.some((m) => m.toLocaleLowerCase('tr-TR').includes(aranan));
    });
  }, [banka, arama, seciliKonu, seciliZorluk]);

  return (
    <section aria-labelledby="banka-baslik" className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1
              id="banka-baslik"
              className="text-2xl font-semibold tracking-tight text-slate-900"
            >
              Soru Bankası
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Bankadaki tüm sorular tarayıcınızda saklanır. Konu etiketine ve
              zorluğa göre süzebilir, düzenleyebilir veya yeni soru
              ekleyebilirsiniz.
            </p>
          </div>

          <button
            type="button"
            onClick={onYeniSoruAc}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Soru</span>
          </button>
        </div>

        {/* Süzme ve arama çubuğu */}
        <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Soru, kimlik, cevap veya kaynak ara..."
              aria-label="Soru bankasında ara"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={seciliKonu}
              onChange={(e) => setSeciliKonu(e.target.value)}
              aria-label="Konu etiketine göre süz"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            >
              <option value="tumu">Tüm Konular</option>
              {konular.map((konu) => (
                <option key={konu} value={konu}>
                  {konu}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 lg:col-span-4">
            {(
              [
                { id: 'tumu', etiket: 'Tümü' },
                { id: 'kolay', etiket: 'Kolay' },
                { id: 'orta', etiket: 'Orta' },
                { id: 'zor', etiket: 'Zor' },
              ] as const
            ).map((secenek) => {
              const aktif = seciliZorluk === secenek.id;
              return (
                <button
                  key={secenek.id}
                  type="button"
                  onClick={() => setSeciliZorluk(secenek.id)}
                  className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    aktif
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {secenek.etiket}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">
            Gösterilen: <strong className="text-slate-800">{suzulenSorular.length}</strong>{' '}
            / {banka.length} soru
          </span>
          {(arama || seciliKonu !== 'tumu' || seciliZorluk !== 'tumu') && (
            <button
              type="button"
              onClick={() => {
                setArama('');
                setSeciliKonu('tumu');
                setSeciliZorluk('tumu');
              }}
              className="font-medium text-blue-700 hover:text-blue-800"
            >
              Süzgeçleri Temizle
            </button>
          )}
        </div>
      </div>

      {/* Tablo / Boş Durum */}
      {!yuklendi ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Soru bankası yükleniyor...
        </div>
      ) : banka.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
            <Database className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            Soru bankanız henüz boş
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Bir ders belgesinden soru çıkarıp onaylayabilir veya elle yeni soru
            ekleyebilirsiniz.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBelgeyeGit}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Belgeden Soru Çıkar
            </button>
            <button
              type="button"
              onClick={onYeniSoruAc}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Elle Soru Ekle
            </button>
          </div>
        </div>
      ) : suzulenSorular.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            Seçili süzgeçlere uyan soru bulunamadı.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Arama terimini değiştirin veya süzgeçleri temizleyin.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3 whitespace-nowrap">Kimlik</th>
                  <th className="px-4 py-3">Soru</th>
                  <th className="px-4 py-3 whitespace-nowrap">Konu ve Sınıf</th>
                  <th className="px-4 py-3 whitespace-nowrap">Zorluk</th>
                  <th className="px-4 py-3">Doğru Cevap</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    İşlemler
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {suzulenSorular.map((soru) => {
                  const detayAcik = acikSatirId === soru.id;
                  const silOnayli = silOnayId === soru.id;

                  return (
                    <Fragment key={soru.id}>
                      <tr className="transition-colors hover:bg-slate-50/70">
                        <td className="px-4 py-3 align-top font-mono text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                          {soru.id}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <p className="font-medium text-slate-900 leading-snug max-w-md">
                            {soru.soru}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Konum: {soru.belgedekiYeri}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top text-xs text-slate-700">
                          <p className="font-medium text-slate-800">
                            {soru.konuEtiketi}
                          </p>
                          <p className="mt-0.5 text-slate-500">
                            {soru.sinifSeviyesi}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top text-xs font-medium whitespace-nowrap">
                          <span
                            className={
                              soru.zorluk === 'kolay'
                                ? 'text-emerald-700'
                                : soru.zorluk === 'orta'
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                            }
                          >
                            {ZORLUK_ETIKETLERI[soru.zorluk]}
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top text-xs text-emerald-800 font-medium max-w-[200px]">
                          {soru.dogruCevap}
                        </td>
                        <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setAcikSatirId(detayAcik ? null : soru.id)
                              }
                              aria-expanded={detayAcik}
                              aria-label="Seçenekleri ve açıklamayı göster"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {detayAcik ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                              <span>Detay</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onDuzenle(soru)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Düzenle</span>
                            </button>

                            {!silOnayli ? (
                              <button
                                type="button"
                                onClick={() => setSilOnayId(soru.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Sil</span>
                              </button>
                            ) : (
                              <div className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSilOnayId(null);
                                    onSil(soru.id);
                                  }}
                                  className="text-xs font-semibold text-red-700 hover:underline"
                                >
                                  Onayla
                                </button>
                                <span className="text-slate-300">|</span>
                                <button
                                  type="button"
                                  onClick={() => setSilOnayId(null)}
                                  className="text-xs text-slate-600 hover:underline"
                                >
                                  İptal
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>

                      {detayAcik && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={6} className="px-6 py-4">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                              {soru.secenekler.map((secenek, i) => {
                                const harf = ['A', 'B', 'C', 'D'][i];
                                const dogru = secenek === soru.dogruCevap;
                                return (
                                  <div
                                    key={`${soru.id}-${harf}`}
                                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                                      dogru
                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold'
                                        : 'border-slate-200 bg-white text-slate-700'
                                    }`}
                                  >
                                    <span>
                                      <strong className="font-mono text-slate-500 mr-1.5">
                                        {harf})
                                      </strong>
                                      {secenek}
                                    </span>
                                    {dogru && (
                                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                            <p className="mt-3 text-xs text-slate-600">
                              <strong className="text-slate-800">Açıklama: </strong>
                              {soru.aciklama}
                            </p>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
