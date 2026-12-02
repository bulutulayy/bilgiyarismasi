'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Pencil,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { ayniSoruVarMi, soruMetniNormalize } from '@/lib/storage';
import {
  SINIF_SEVIYELERI,
  ZORLUK_ETIKETLERI,
  type BankaSorusu,
  type IncelemeSorusu,
  type ZorlukSeviyesi,
} from '@/lib/types';

interface GozdenGecirmeEkraniProps {
  kaynakBasligi: string;
  sorular: IncelemeSorusu[];
  mevcutBanka: BankaSorusu[];
  onSorulariGuncelle: (guncel: IncelemeSorusu[]) => void;
  onBankayaKaydet: (onaylananlar: IncelemeSorusu[]) => void;
  onListeyiTemizle: () => void;
}

export default function GozdenGecirmeEkrani({
  kaynakBasligi,
  sorular,
  mevcutBanka,
  onSorulariGuncelle,
  onBankayaKaydet,
  onListeyiTemizle,
}: GozdenGecirmeEkraniProps) {
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null);
  const [formVerisi, setFormVerisi] = useState<IncelemeSorusu | null>(null);
  const [duzenlemeHatasi, setDuzenlemeHatasi] = useState<string | null>(null);
  const [kayitUyarisi, setKayitUyarisi] = useState<string | null>(null);
  const [temizleOnayi, setTemizleOnayi] = useState(false);

  const onaylananlar = sorular.filter((s) => s.onaylandi);

  const onayiDegistir = (tempId: string) => {
    setKayitUyarisi(null);
    onSorulariGuncelle(
      sorular.map((s) =>
        s.tempId === tempId ? { ...s, onaylandi: !s.onaylandi } : s
      )
    );
  };

  const tumunuOnayla = () => {
    setKayitUyarisi(null);
    onSorulariGuncelle(sorular.map((s) => ({ ...s, onaylandi: true })));
  };

  const soruyuSil = (tempId: string) => {
    setKayitUyarisi(null);
    if (duzenlenenId === tempId) {
      setDuzenlenenId(null);
      setFormVerisi(null);
    }
    onSorulariGuncelle(sorular.filter((s) => s.tempId !== tempId));
  };

  const duzenlemeyiBaslat = (soru: IncelemeSorusu) => {
    setDuzenlenenId(soru.tempId);
    setFormVerisi({
      ...soru,
      secenekler: [...soru.secenekler] as [string, string, string, string],
    });
    setDuzenlemeHatasi(null);
  };

  const duzenlemeyiIptalEt = () => {
    setDuzenlenenId(null);
    setFormVerisi(null);
    setDuzenlemeHatasi(null);
  };

  const duzenlemeyiKaydet = () => {
    if (!formVerisi) return;
    const temizSoru = formVerisi.soru.trim();
    const temizSecenekler = formVerisi.secenekler.map((s) => s.trim()) as [
      string,
      string,
      string,
      string,
    ];
    const temizAciklama = formVerisi.aciklama.trim();
    const temizYer = formVerisi.belgedekiYeri.trim();
    const temizKonu = formVerisi.konuEtiketi.trim();

    if (!temizSoru) {
      setDuzenlemeHatasi('Soru metni boş bırakılamaz.');
      return;
    }
    if (temizSecenekler.some((s) => !s)) {
      setDuzenlemeHatasi('Dört seçeneğin tamamı dolu olmalıdır.');
      return;
    }
    if (!temizAciklama) {
      setDuzenlemeHatasi('Açıklama alanı boş bırakılamaz.');
      return;
    }
    if (!temizYer) {
      setDuzenlemeHatasi('Belgedeki yeri boş bırakılamaz.');
      return;
    }
    if (!temizKonu) {
      setDuzenlemeHatasi('Konu etiketi boş bırakılamaz.');
      return;
    }

    const dogruIndeks = Math.max(
      0,
      formVerisi.secenekler.findIndex((s) => s === formVerisi.dogruCevap)
    );
    const guncellenmis: IncelemeSorusu = {
      ...formVerisi,
      soru: temizSoru,
      secenekler: temizSecenekler,
      dogruCevap: temizSecenekler[dogruIndeks] ?? temizSecenekler[0],
      aciklama: temizAciklama,
      belgedekiYeri: temizYer,
      konuEtiketi: temizKonu,
    };

    onSorulariGuncelle(
      sorular.map((s) => (s.tempId === guncellenmis.tempId ? guncellenmis : s))
    );
    setDuzenlenenId(null);
    setFormVerisi(null);
    setDuzenlemeHatasi(null);
  };

  const bankayaKaydetTiklandi = () => {
    if (onaylananlar.length === 0) {
      setKayitUyarisi('Bankaya kaydetmek için önce en az bir soruyu onaylayın.');
      return;
    }

    // Aynı soru kontrolü (banka ile ve kendi içinde)
    const yinelenenler: string[] = [];
    const gorulenNormlar = new Set<string>();

    for (const s of onaylananlar) {
      const norm = soruMetniNormalize(s.soru);
      const bankadaVar = ayniSoruVarMi(mevcutBanka, s.soru);
      if (bankadaVar || gorulenNormlar.has(norm)) {
        yinelenenler.push(s.soru);
      }
      gorulenNormlar.add(norm);
    }

    if (yinelenenler.length > 0 && !kayitUyarisi) {
      setKayitUyarisi(
        `Uyarı: Onaylananlar arasında bankada zaten bulunan veya yinelenen ${yinelenenler.length} soru tespit edildi ("${yinelenenler[0].slice(0, 60)}..."). Yine de kaydetmek için düğmeye tekrar basın ya da ilgili soruları düzenleyin/silin.`
      );
      return;
    }

    setKayitUyarisi(null);
    onBankayaKaydet(onaylananlar);
  };

  return (
    <section aria-labelledby="inceleme-baslik" className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{kaynakBasligi}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{sorular.length} soru hazırlandı</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-emerald-700">
                {onaylananlar.length} onaylandı
              </span>
            </div>
            <h2
              id="inceleme-baslik"
              className="mt-1 text-xl font-semibold text-slate-900"
            >
              Gözden Geçirme Ekranı
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Sorular onaylanıp kaydedilmeden bankaya aktarılmaz. Kaydedilmeyen
              sorular bu ekrandan çıkıldığında silinir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={tumunuOnayla}
              disabled={onaylananlar.length === sorular.length}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Check className="h-4 w-4" />
              <span>Tümünü Onayla</span>
            </button>

            {!temizleOnayi ? (
              <button
                type="button"
                onClick={() => setTemizleOnayi(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-4 w-4" />
                <span>Listeyi Temizle</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5">
                <span className="text-xs font-medium text-red-800">
                  Emin misiniz?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTemizleOnayi(false);
                    onListeyiTemizle();
                  }}
                  className="rounded bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                >
                  Evet, Sil
                </button>
                <button
                  type="button"
                  onClick={() => setTemizleOnayi(false)}
                  className="rounded bg-white px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50"
                >
                  Vazgeç
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={bankayaKaydetTiklandi}
              disabled={onaylananlar.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap shrink-0"
            >
              <Save className="h-4 w-4" />
              <span className="tabular-nums">
                Onaylananları Bankaya Kaydet ({onaylananlar.length})
              </span>
            </button>
          </div>
        </div>

        {kayitUyarisi && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <span>{kayitUyarisi}</span>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {sorular.map((soru, index) => {
          const duzenleniyor = duzenlenenId === soru.tempId && formVerisi;
          const bankadaTekrar = ayniSoruVarMi(mevcutBanka, soru.soru);

          return (
            <article
              key={soru.tempId}
              className={`rounded-xl border bg-white p-5 sm:p-6 transition-colors ${
                soru.onaylandi
                  ? 'border-emerald-300 bg-emerald-50/15'
                  : 'border-slate-200'
              }`}
            >
              {duzenleniyor ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="text-sm font-semibold text-slate-900 tabular-nums">
                      Soru {index + 1} Düzenleniyor
                    </span>
                    <button
                      type="button"
                      onClick={duzenlemeyiIptalEt}
                      className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      aria-label="Düzenlemeyi iptal et"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {duzenlemeHatasi && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                    >
                      {duzenlemeHatasi}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Konu Etiketi
                      </label>
                      <input
                        type="text"
                        value={formVerisi.konuEtiketi}
                        onChange={(e) =>
                          setFormVerisi({
                            ...formVerisi,
                            konuEtiketi: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Sınıf Seviyesi
                      </label>
                      <select
                        value={formVerisi.sinifSeviyesi}
                        onChange={(e) =>
                          setFormVerisi({
                            ...formVerisi,
                            sinifSeviyesi: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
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
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Soru Metni
                    </label>
                    <textarea
                      rows={2}
                      value={formVerisi.soru}
                      onChange={(e) =>
                        setFormVerisi({ ...formVerisi, soru: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>

                  <div>
                    <span className="mb-2 block text-xs font-medium text-slate-700">
                      Seçenekler (Doğru cevabı seçin)
                    </span>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {(['A', 'B', 'C', 'D'] as const).map((harf, idx) => {
                        const secili =
                          formVerisi.dogruCevap === formVerisi.secenekler[idx];
                        return (
                          <div
                            key={harf}
                            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
                              secili
                                ? 'border-emerald-400 bg-emerald-50/40'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`dogru-${formVerisi.tempId}`}
                              checked={secili}
                              onChange={() =>
                                setFormVerisi({
                                  ...formVerisi,
                                  dogruCevap: formVerisi.secenekler[idx],
                                })
                              }
                              aria-label={`${harf} seçeneğini doğru cevap yap`}
                              className="h-4 w-4 accent-blue-700 cursor-pointer"
                            />
                            <span className="text-xs font-mono font-semibold text-slate-500">
                              {harf})
                            </span>
                            <input
                              type="text"
                              value={formVerisi.secenekler[idx]}
                              onChange={(e) => {
                                const yeniSecenekler = [
                                  ...formVerisi.secenekler,
                                ] as [string, string, string, string];
                                const eski = yeniSecenekler[idx];
                                yeniSecenekler[idx] = e.target.value;
                                setFormVerisi({
                                  ...formVerisi,
                                  secenekler: yeniSecenekler,
                                  dogruCevap:
                                    formVerisi.dogruCevap === eski
                                      ? e.target.value
                                      : formVerisi.dogruCevap,
                                });
                              }}
                              className="w-full bg-transparent text-sm text-slate-900 focus:outline-none"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Açıklama
                    </label>
                    <input
                      type="text"
                      value={formVerisi.aciklama}
                      onChange={(e) =>
                        setFormVerisi({
                          ...formVerisi,
                          aciklama: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Zorluk
                      </label>
                      <select
                        value={formVerisi.zorluk}
                        onChange={(e) =>
                          setFormVerisi({
                            ...formVerisi,
                            zorluk: e.target.value as ZorlukSeviyesi,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                      >
                        <option value="kolay">Kolay</option>
                        <option value="orta">Orta</option>
                        <option value="zor">Zor</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Belgedeki Yeri
                      </label>
                      <input
                        type="text"
                        value={formVerisi.belgedekiYeri}
                        onChange={(e) =>
                          setFormVerisi({
                            ...formVerisi,
                            belgedekiYeri: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={duzenlemeyiIptalEt}
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      İptal
                    </button>
                    <button
                      type="button"
                      onClick={duzenlemeyiKaydet}
                      className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-blue-800"
                    >
                      Değişiklikleri Uygula
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        Soru {String(index + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{soru.konuEtiketi}</span>
                      <span aria-hidden="true">·</span>
                      <span>{soru.sinifSeviyesi}</span>
                      <span aria-hidden="true">·</span>
                      <span>Zorluk: {ZORLUK_ETIKETLERI[soru.zorluk]}</span>
                      <span aria-hidden="true">·</span>
                      <span>Konum: {soru.belgedekiYeri}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-medium">
                      {soru.onaylandi ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Onaylandı
                        </span>
                      ) : (
                        <span className="text-amber-700">Onay bekliyor</span>
                      )}
                    </div>
                  </div>

                  {bankadaTekrar && (
                    <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>
                        Uyarı: Bu soru metni bankada zaten mevcut ({bankadaTekrar.id}).
                      </span>
                    </div>
                  )}

                  <h3 className="mt-3.5 text-base font-semibold leading-snug text-slate-900">
                    {soru.soru}
                  </h3>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {soru.secenekler.map((secenek, sIdx) => {
                      const harf = ['A', 'B', 'C', 'D'][sIdx];
                      const dogruMu = secenek === soru.dogruCevap;
                      return (
                        <div
                          key={`${soru.tempId}-${harf}`}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
                            dogruMu
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-950 font-medium'
                              : 'border-slate-200 bg-slate-50/70 text-slate-700'
                          }`}
                        >
                          <div className="flex items-baseline gap-2 min-w-0">
                            <span className="font-mono text-xs font-semibold text-slate-500 shrink-0">
                              {harf})
                            </span>
                            <span className="break-words">{secenek}</span>
                          </div>
                          {dogruMu && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                              <Check className="h-3.5 w-3.5" />
                              Doğru cevap
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-3.5 text-sm text-slate-600">
                    <span className="font-medium text-slate-800">Açıklama: </span>
                    {soru.aciklama}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => onayiDegistir(soru.tempId)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                        soru.onaylandi
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      <span>{soru.onaylandi ? 'Onaylandı' : 'Onayla'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => duzenlemeyiBaslat(soru)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Pencil className="h-4 w-4" />
                      <span>Düzenle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => soruyuSil(soru.tempId)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Sil</span>
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
