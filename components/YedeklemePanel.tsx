'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileUp,
  Upload,
} from 'lucide-react';
import {
  jsonIceAktarVeDenetle,
  type IceAktarmaSonucu,
} from '@/lib/storage';
import type { BankaSorusu, IncelemeSorusu } from '@/lib/types';

interface YedeklemePanelProps {
  banka: BankaSorusu[];
  onGozdenGecirmeyeGonder: (sorular: IncelemeSorusu[], kaynak: string) => void;
}

export default function YedeklemePanel({
  banka,
  onGozdenGecirmeyeGonder,
}: YedeklemePanelProps) {
  const [disaAktarmaKapsami, setDisaAktarmaKapsami] = useState<string>('tumu');
  const [jsonMetni, setJsonMetni] = useState('');
  const [yuklenenDosyaAdi, setYuklenenDosyaAdi] = useState<string | null>(null);
  const [denetimSonucu, setDenetimSonucu] = useState<IceAktarmaSonucu | null>(
    null
  );
  const dosyaInputRef = useRef<HTMLInputElement | null>(null);

  const konular = useMemo(() => {
    const set = new Set<string>();
    for (const s of banka) {
      if (s.konuEtiketi.trim()) {
        set.add(s.konuEtiketi.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr-TR'));
  }, [banka]);

  const disaAktarilacakSorular = useMemo(() => {
    if (disaAktarmaKapsami === 'tumu') return banka;
    return banka.filter((s) => s.konuEtiketi === disaAktarmaKapsami);
  }, [banka, disaAktarmaKapsami]);

  const jsonIndir = () => {
    if (disaAktarilacakSorular.length === 0) return;
    const veri = JSON.stringify(disaAktarilacakSorular, null, 2);
    const blob = new Blob([veri], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const tarih = new Date().toISOString().slice(0, 10);
    const konuSlug =
      disaAktarmaKapsami === 'tumu'
        ? 'tum-banka'
        : disaAktarmaKapsami
            .toLocaleLowerCase('tr-TR')
            .replace(/[^a-z0-9çğıöşü]+/gi, '-')
            .replace(/^-|-$/g, '') || 'konu';

    const link = document.createElement('a');
    link.href = url;
    link.download = `soru-bankasi-${konuSlug}-${tarih}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const jsonDosyasiSecildi = async (dosya: File | null) => {
    if (!dosya) return;
    setYuklenenDosyaAdi(dosya.name);
    const icerik = await dosya.text();
    setJsonMetni(icerik);
    setDenetimSonucu(jsonIceAktarVeDenetle(icerik));
  };

  const metniDenetle = () => {
    setDenetimSonucu(jsonIceAktarVeDenetle(jsonMetni));
  };

  const gecerlileriGonder = () => {
    if (!denetimSonucu || denetimSonucu.gecerliler.length === 0) return;
    onGozdenGecirmeyeGonder(
      denetimSonucu.gecerliler,
      yuklenenDosyaAdi
        ? `İçe Aktarılan Dosya: ${yuklenenDosyaAdi}`
        : 'İçe Aktarılan JSON Kayıtları'
    );
  };

  return (
    <section aria-labelledby="yedekleme-baslik" className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1
          id="yedekleme-baslik"
          className="text-2xl font-semibold tracking-tight text-slate-900"
        >
          Yedekleme ve Aktarım
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Soru bankanızı JSON formatında yedekleyebilir veya başka bir yedekten
          soru aktarabilirsiniz. İçe aktarılan geçerli kayıtlar doğrudan
          bankaya değil, önce gözden geçirme ekranına gönderilir.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Dışa Aktar */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <Download className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900">
              Soruları Dışa Aktar
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Bankanın tamamını ya da yalnızca seçili konu etiketine ait soruları
            JSON dosyası olarak bilgisayarınıza indirin.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="disa-aktar-kapsam"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Aktarılacak Kapsam
              </label>
              <select
                id="disa-aktar-kapsam"
                value={disaAktarmaKapsami}
                onChange={(e) => setDisaAktarmaKapsami(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                <option value="tumu">Bankanın Tamamı</option>
                {konular.map((k) => (
                  <option key={k} value={k}>
                    Konu: {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              İndirilecek soru sayısı:{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {disaAktarilacakSorular.length}
              </strong>
            </div>

            <button
              type="button"
              onClick={jsonIndir}
              disabled={disaAktarilacakSorular.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Download className="h-4 w-4" />
              <span>JSON Olarak İndir</span>
            </button>
          </div>
        </div>

        {/* İçe Aktar */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <Upload className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900">
              Soruları İçe Aktar
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Bir JSON dosyası yükleyin veya JSON metnini yapıştırın. Her kayıt
            alan bütünlüğü, 4 seçenek kuralı, doğru cevap eşleşmesi ve zorluk
            değeri açısından denetlenir.
          </p>

          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={dosyaInputRef}
                id="json-dosya-input"
                type="file"
                accept=".json,application/json"
                onChange={(e) =>
                  jsonDosyasiSecildi(e.target.files?.[0] ?? null)
                }
                className="sr-only"
              />
              <label
                htmlFor="json-dosya-input"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <FileUp className="h-4 w-4" />
                <span>JSON Dosyası Seç</span>
              </label>
              {yuklenenDosyaAdi && (
                <span className="text-xs font-mono text-slate-600">
                  {yuklenenDosyaAdi}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="json-metin-alani"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                JSON İçeriği
              </label>
              <textarea
                id="json-metin-alani"
                rows={7}
                value={jsonMetni}
                onChange={(e) => {
                  setJsonMetni(e.target.value);
                  setDenetimSonucu(null);
                }}
                placeholder='[{"soru": "...", "secenekler": ["A", "B", "C", "D"], "dogruCevap": "A", "aciklama": "...", "zorluk": "kolay", "belgedekiYeri": "Sayfa 1"}]'
                className="w-full rounded-lg border border-slate-300 bg-slate-50/50 p-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={metniDenetle}
                disabled={!jsonMetni.trim()}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Kayıtları Denetle
              </button>

              {denetimSonucu && denetimSonucu.gecerliler.length > 0 && (
                <button
                  type="button"
                  onClick={gecerlileriGonder}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
                >
                  <span className="tabular-nums">
                    Geçerli Soruları Gözden Geçirme Ekranına Gönder (
                    {denetimSonucu.gecerliler.length})
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {denetimSonucu && (
              <div className="space-y-3 pt-2">
                {denetimSonucu.genelHata ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-900"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                    <span>{denetimSonucu.genelHata}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 tabular-nums">
                        <CheckCircle2 className="h-4 w-4" />
                        Geçerli kayıt: {denetimSonucu.gecerliler.length}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${
                          denetimSonucu.hatalar.length > 0
                            ? 'text-red-700'
                            : 'text-slate-600'
                        }`}
                      >
                        <AlertTriangle className="h-4 w-4" />
                        Hatalı kayıt: {denetimSonucu.hatalar.length}
                      </span>
                    </div>

                    {denetimSonucu.hatalar.length > 0 && (
                      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                        <h3 className="text-xs font-semibold text-red-900">
                          Hatalı Kayıtlar (İçe aktarılmayacak)
                        </h3>
                        <ul className="mt-2 max-h-56 space-y-1.5 overflow-y-auto text-xs text-red-800">
                          {denetimSonucu.hatalar.map((h) => (
                            <li
                              key={`${h.satir}-${h.sebep}`}
                              className="font-mono tabular-nums"
                            >
                              <span className="font-semibold">
                                Kayıt #{h.satir}:
                              </span>{' '}
                              {h.sebep}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
