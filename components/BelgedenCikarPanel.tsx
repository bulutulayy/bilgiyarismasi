'use client';

import { useRef, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  SINIF_SEVIYELERI,
  type BankaSorusu,
  type HamSoru,
  type IncelemeSorusu,
} from '@/lib/types';
import GozdenGecirmeEkrani from './GozdenGecirmeEkrani';

const MAX_DOSYA_BOYUTU = 4 * 1024 * 1024; // 4 MB

interface BelgedenCikarPanelProps {
  incelemeSorulari: IncelemeSorusu[];
  incelemeKaynagi: string;
  mevcutBanka: BankaSorusu[];
  onSorularCikarildi: (sorular: IncelemeSorusu[], kaynak: string) => void;
  onIncelemeGuncelle: (guncel: IncelemeSorusu[]) => void;
  onBankayaKaydet: (onaylananlar: IncelemeSorusu[]) => void;
  onIncelemeTemizle: () => void;
}

function boyutBicimle(byte: number): string {
  if (byte < 1024) return `${byte} B`;
  if (byte < 1024 * 1024) return `${(byte / 1024).toFixed(1)} KB`;
  return `${(byte / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BelgedenCikarPanel({
  incelemeSorulari,
  incelemeKaynagi,
  mevcutBanka,
  onSorularCikarildi,
  onIncelemeGuncelle,
  onBankayaKaydet,
  onIncelemeTemizle,
}: BelgedenCikarPanelProps) {
  const dosyaInputRef = useRef<HTMLInputElement | null>(null);
  const [seciliDosya, setSeciliDosya] = useState<File | null>(null);
  const [konuEtiketi, setKonuEtiketi] = useState('');
  const [sinifSeviyesi, setSinifSeviyesi] = useState<string>(SINIF_SEVIYELERI[3]);
  const [soruSayisi, setSoruSayisi] = useState<number>(10);
  const [kolaySayisi, setKolaySayisi] = useState<number>(3);
  const [ortaSayisi, setOrtaSayisi] = useState<number>(4);
  const [zorSayisi, setZorSayisi] = useState<number>(3);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hataMesaji, setHataMesaji] = useState<string | null>(null);

  const dagilimToplami = kolaySayisi + ortaSayisi + zorSayisi;
  const dagilimGecerli = dagilimToplami === soruSayisi;

  const esitDagit = (toplam: number) => {
    const kolay = Math.round(toplam * 0.3);
    const zor = Math.round(toplam * 0.3);
    const orta = toplam - kolay - zor;
    setKolaySayisi(kolay);
    setOrtaSayisi(orta);
    setZorSayisi(zor);
  };

  const soruSayisiDegisti = (yeniSayi: number) => {
    const sinirli = Math.max(5, Math.min(20, yeniSayi));
    setSoruSayisi(sinirli);
    esitDagit(sinirli);
  };

  const dosyaSecildi = (dosya: File | null) => {
    setHataMesaji(null);
    if (!dosya) {
      setSeciliDosya(null);
      return;
    }

    if (dosya.size > MAX_DOSYA_BOYUTU) {
      setSeciliDosya(null);
      if (dosyaInputRef.current) {
        dosyaInputRef.current.value = '';
      }
      setHataMesaji(
        'Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin.'
      );
      return;
    }

    const ad = dosya.name.toLowerCase();
    if (!ad.endsWith('.pdf') && !ad.endsWith('.docx') && !ad.endsWith('.txt')) {
      setSeciliDosya(null);
      if (dosyaInputRef.current) {
        dosyaInputRef.current.value = '';
      }
      setHataMesaji(
        'Yalnızca PDF, DOCX veya TXT formatında belge yükleyebilirsiniz.'
      );
      return;
    }

    setSeciliDosya(dosya);
  };

  const sorulariCikar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (yukleniyor) return;
    setHataMesaji(null);

    if (!seciliDosya) {
      setHataMesaji('Lütfen önce PDF, DOCX veya TXT formatında bir belge seçin.');
      return;
    }

    if (seciliDosya.size > MAX_DOSYA_BOYUTU) {
      setHataMesaji(
        'Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin.'
      );
      return;
    }

    const temizKonu = konuEtiketi.trim();
    if (!temizKonu) {
      setHataMesaji('Lütfen bir konu etiketi girin (örneğin "7. sınıf Fen, Kuvvet ve Enerji").');
      return;
    }

    if (!dagilimGecerli) {
      setHataMesaji(
        `Zorluk dağılımı toplamı (${dagilimToplami}) seçilen soru sayısına (${soruSayisi}) eşit olmalıdır.`
      );
      return;
    }

    setYukleniyor(true);
    try {
      const formData = new FormData();
      formData.append('dosya', seciliDosya);
      formData.append('konuEtiketi', temizKonu);
      formData.append('sinifSeviyesi', sinifSeviyesi);
      formData.append('soruSayisi', String(soruSayisi));
      formData.append('kolaySayisi', String(kolaySayisi));
      formData.append('ortaSayisi', String(ortaSayisi));
      formData.append('zorSayisi', String(zorSayisi));

      const response = await fetch('/api/sorulari-cikar', {
        method: 'POST',
        body: formData,
      });

      const hamYanit = await response.text();
      let veri: { sorular?: HamSoru[]; error?: string } | null = null;
      if (hamYanit) {
        try {
          veri = JSON.parse(hamYanit) as {
            sorular?: HamSoru[];
            error?: string;
          };
        } catch {
          veri = null;
        }
      }

      if (!response.ok) {
        setHataMesaji(
          veri?.error || `İstek başarısız oldu (HTTP ${response.status}).`
        );
        return;
      }

      if (!veri) {
        setHataMesaji(
          'Sunucudan geçerli JSON yanıtı alınamadı. Sayfayı yenileyip tekrar deneyin.'
        );
        return;
      }

      const gelenSorular = Array.isArray(veri.sorular) ? veri.sorular : [];
      if (gelenSorular.length === 0) {
        setHataMesaji(
          'Belgeden çıkarılacak soru bulunamadı. Belgenin metin içerdiğinden (taranmış görsel olmadığından) emin olun.'
        );
        return;
      }

      const incelemeListesi: IncelemeSorusu[] = gelenSorular.map((s, i) => ({
        ...s,
        tempId: `ext-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        konuEtiketi: temizKonu,
        sinifSeviyesi,
        onaylandi: false,
      }));

      onSorularCikarildi(
        incelemeListesi,
        `Belgeden Çıkarılanlar: ${seciliDosya.name}`
      );
    } catch (err) {
      const detay = err instanceof Error ? err.message : '';
      const agHatasiMi =
        detay.toLowerCase().includes('failed to fetch') ||
        detay.toLowerCase().includes('networkerror') ||
        detay.toLowerCase().includes('load failed');

      setHataMesaji(
        agHatasiMi
          ? 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin, belge başka bir programda (Word gibi) açıksa kapatın ya da belgeyi daha küçük parçalara bölüp TXT olarak yeniden deneyin.'
          : detay
            ? `Bağlantı hatası: ${detay}`
            : 'Sunucuya bağlanırken beklenmeyen bir hata oluştu.'
      );
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Belgeden Soru Çıkar
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Ders notu, sunum özeti veya çalışma kağıdını yükleyin. Üretilen
            sorular önce gözden geçirme ekranına gelir; onayladıklarınız soru
            bankasına kaydedilir.
          </p>
        </div>

        {hataMesaji && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          >
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
            <span>{hataMesaji}</span>
          </div>
        )}

        <form onSubmit={sorulariCikar} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Sol sütun: Belge yükleme */}
            <div className="lg:col-span-5">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Belge (PDF, DOCX veya TXT — En fazla 4 MB)
              </label>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.files?.[0] ?? null;
                  dosyaSecildi(dropped);
                }}
                className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition-colors hover:border-blue-600 hover:bg-blue-50/30"
              >
                <input
                  ref={dosyaInputRef}
                  id="belge-yukle-input"
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={(e) => dosyaSecildi(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />

                {seciliDosya ? (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 break-all">
                        {seciliDosya.name}
                      </p>
                      <p className="mt-1 text-xs font-mono tabular-nums text-slate-500">
                        {boyutBicimle(seciliDosya.size)}
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <label
                        htmlFor="belge-yukle-input"
                        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Değiştir
                      </label>
                      <button
                        type="button"
                        onClick={() => dosyaSecildi(null)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Kaldır
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
                      <Upload className="h-5 w-5" />
                    </div>
                    <div>
                      <label
                        htmlFor="belge-yukle-input"
                        className="cursor-pointer text-sm font-semibold text-blue-700 hover:text-blue-800"
                      >
                        Bilgisayardan belge seçin
                      </label>
                      <p className="mt-1 text-xs text-slate-500">
                        veya dosyayı buraya sürükleyip bırakın
                      </p>
                    </div>
                    <p className="text-xs text-slate-500">
                      PDF · DOCX · TXT (maksimum 4 MB)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Sağ sütun: Ölçütler */}
            <div className="space-y-5 lg:col-span-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="konu-etiketi"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Konu Etiketi
                  </label>
                  <input
                    id="konu-etiketi"
                    type="text"
                    value={konuEtiketi}
                    onChange={(e) => setKonuEtiketi(e.target.value)}
                    placeholder="Örn: 7. sınıf Fen, Kuvvet ve Enerji"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sinif-seviyesi"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Sınıf Seviyesi
                  </label>
                  <select
                    id="sinif-seviyesi"
                    value={sinifSeviyesi}
                    onChange={(e) => setSinifSeviyesi(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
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
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="soru-sayisi-range"
                    className="text-sm font-medium text-slate-700"
                  >
                    Soru Sayısı (5–20)
                  </label>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {soruSayisi} soru
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <input
                    id="soru-sayisi-range"
                    type="range"
                    min={5}
                    max={20}
                    value={soruSayisi}
                    onChange={(e) => soruSayisiDegisti(Number(e.target.value))}
                    className="h-2 flex-1 cursor-pointer accent-blue-700"
                  />
                  <input
                    type="number"
                    min={5}
                    max={20}
                    value={soruSayisi}
                    onChange={(e) => soruSayisiDegisti(Number(e.target.value))}
                    aria-label="Soru sayısı sayısal giriş"
                    className="w-20 rounded-lg border border-slate-300 px-3 py-1.5 text-center font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">
                    Zorluk Dağılımı
                  </span>
                  <div className="flex items-center gap-3 text-xs">
                    <span
                      className={`font-mono tabular-nums ${
                        dagilimGecerli
                          ? 'text-slate-600'
                          : 'font-semibold text-red-700'
                      }`}
                    >
                      Toplam: {dagilimToplami} / {soruSayisi}
                    </span>
                    <button
                      type="button"
                      onClick={() => esitDagit(soruSayisi)}
                      className="font-medium text-blue-700 hover:text-blue-800"
                    >
                      Dengeli Dağıt
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <label
                      htmlFor="kolay-sayisi"
                      className="block text-xs font-medium text-slate-600"
                    >
                      Kolay
                    </label>
                    <input
                      id="kolay-sayisi"
                      type="number"
                      min={0}
                      max={20}
                      value={kolaySayisi}
                      onChange={(e) =>
                        setKolaySayisi(Math.max(0, Number(e.target.value)))
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <label
                      htmlFor="orta-sayisi"
                      className="block text-xs font-medium text-slate-600"
                    >
                      Orta
                    </label>
                    <input
                      id="orta-sayisi"
                      type="number"
                      min={0}
                      max={20}
                      value={ortaSayisi}
                      onChange={(e) =>
                        setOrtaSayisi(Math.max(0, Number(e.target.value)))
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <label
                      htmlFor="zor-sayisi"
                      className="block text-xs font-medium text-slate-600"
                    >
                      Zor
                    </label>
                    <input
                      id="zor-sayisi"
                      type="number"
                      min={0}
                      max={20}
                      value={zorSayisi}
                      onChange={(e) =>
                        setZorSayisi(Math.max(0, Number(e.target.value)))
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Yalnızca yüklenen belgedeki bilgiler kullanılır; kişisel veriler
              sorulara taşınmaz.
            </p>
            <button
              type="submit"
              disabled={yukleniyor}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-400 whitespace-nowrap shrink-0"
            >
              {yukleniyor ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sorular Hazırlanıyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Soruları Çıkar</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {incelemeSorulari.length > 0 && (
        <GozdenGecirmeEkrani
          kaynakBasligi={incelemeKaynagi}
          sorular={incelemeSorulari}
          mevcutBanka={mevcutBanka}
          onSorulariGuncelle={onIncelemeGuncelle}
          onBankayaKaydet={onBankayaKaydet}
          onListeyiTemizle={onIncelemeTemizle}
        />
      )}
    </div>
  );
}
