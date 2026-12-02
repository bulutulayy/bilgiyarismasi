'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Trophy, X } from 'lucide-react';
import {
  bankaAboneOl,
  bankaClientSnapshot,
  bankaServerSnapshot,
  bankayiKaydet,
  yeniSoruKimligiUret,
} from '@/lib/storage';
import type {
  AktifBolum,
  BankaSorusu,
  IncelemeSorusu,
} from '@/lib/types';
import TopNav from './TopNav';
import BelgedenCikarPanel from './BelgedenCikarPanel';
import SoruBankasiPanel from './SoruBankasiPanel';
import YedeklemePanel from './YedeklemePanel';
import SoruFormModal, { type SoruFormVerisi } from './SoruFormModal';

const bosAbone = () => () => {};

export default function BilgiYarismasiApp() {
  const [aktifBolum, setAktifBolum] = useState<AktifBolum>('cikar');
  const banka = useSyncExternalStore(
    bankaAboneOl,
    bankaClientSnapshot,
    bankaServerSnapshot
  );
  const yuklendi = useSyncExternalStore(
    bosAbone,
    () => true,
    () => false
  );

  const [incelemeSorulari, setIncelemeSorulari] = useState<IncelemeSorusu[]>(
    []
  );
  const [incelemeKaynagi, setIncelemeKaynagi] = useState<string>('');

  // Sekme değişiminde kaydedilmemiş soru uyarısı
  const [bekleyenHedefBolum, setBekleyenHedefBolum] =
    useState<AktifBolum | null>(null);

  // Manuel soru ekleme / düzenleme modalı
  const [modalAcik, setModalAcik] = useState(false);
  const [duzenlenenSoru, setDuzenlenenSoru] = useState<BankaSorusu | null>(
    null
  );

  // Bildirim mesajı
  const [bildirim, setBildirim] = useState<string | null>(null);

  // Tarayıcı sekmesini kapatırken / yenilerken kaydedilmemiş sorular için uyar
  useEffect(() => {
    if (incelemeSorulari.length === 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [incelemeSorulari.length]);

  useEffect(() => {
    if (!bildirim) return;
    const timer = setTimeout(() => setBildirim(null), 5000);
    return () => clearTimeout(timer);
  }, [bildirim]);

  const mevcutKonular = useMemo(() => {
    const set = new Set<string>();
    for (const s of banka) {
      if (s.konuEtiketi.trim()) set.add(s.konuEtiketi.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr-TR'));
  }, [banka]);

  const bolumSec = (hedef: AktifBolum) => {
    if (hedef === aktifBolum) return;
    if (aktifBolum === 'cikar' && incelemeSorulari.length > 0) {
      setBekleyenHedefBolum(hedef);
      return;
    }
    setAktifBolum(hedef);
  };

  const cikisiOnayla = () => {
    if (!bekleyenHedefBolum) return;
    setIncelemeSorulari([]);
    setIncelemeKaynagi('');
    setAktifBolum(bekleyenHedefBolum);
    setBekleyenHedefBolum(null);
  };

  const onaylananlariBankayaKaydet = (onaylananlar: IncelemeSorusu[]) => {
    const mevcutIds = new Set(banka.map((s) => s.id));
    const simdi = new Date().toISOString();

    const yeniKayitlar: BankaSorusu[] = onaylananlar.map((s) => {
      const yeniId = yeniSoruKimligiUret(mevcutIds);
      mevcutIds.add(yeniId);
      return {
        id: yeniId,
        soru: s.soru,
        secenekler: s.secenekler,
        dogruCevap: s.dogruCevap,
        aciklama: s.aciklama,
        zorluk: s.zorluk,
        belgedekiYeri: s.belgedekiYeri,
        konuEtiketi: s.konuEtiketi,
        sinifSeviyesi: s.sinifSeviyesi,
        olusturmaTarihi: simdi,
      };
    });

    bankayiKaydet([...yeniKayitlar, ...banka]);

    const onaylananIdSet = new Set(onaylananlar.map((s) => s.tempId));
    const kalanlar = incelemeSorulari.filter(
      (s) => !onaylananIdSet.has(s.tempId)
    );
    setIncelemeSorulari(kalanlar);

    if (kalanlar.length === 0) {
      setIncelemeKaynagi('');
      setBildirim(`${yeniKayitlar.length} onaylı soru bankaya kaydedildi.`);
      setAktifBolum('banka');
    } else {
      setBildirim(
        `${yeniKayitlar.length} onaylı soru bankaya kaydedildi. Onaylanmayan ${kalanlar.length} soru hâlâ gözden geçirme listesinde; sayfadan çıkarsanız silinir.`
      );
    }
  };

  const modaldanKaydet = (veri: SoruFormVerisi, duzenlenenId?: string) => {
    if (duzenlenenId) {
      bankayiKaydet(
        banka.map((s) =>
          s.id === duzenlenenId
            ? {
                ...s,
                ...veri,
              }
            : s
        )
      );
      setBildirim(`Soru güncellendi (${duzenlenenId}).`);
    } else {
      const mevcutIds = new Set(banka.map((s) => s.id));
      const yeniId = yeniSoruKimligiUret(mevcutIds);
      const yeniSoru: BankaSorusu = {
        id: yeniId,
        ...veri,
        olusturmaTarihi: new Date().toISOString(),
      };
      bankayiKaydet([yeniSoru, ...banka]);
      setBildirim(`Yeni soru bankaya eklendi (${yeniId}).`);
    }
    setModalAcik(false);
    setDuzenlenenSoru(null);
  };

  const bankadanSil = (id: string) => {
    bankayiKaydet(banka.filter((s) => s.id !== id));
    setBildirim(`Soru bankadan silindi (${id}).`);
  };

  const yeniSoruAc = () => {
    setDuzenlenenSoru(null);
    setModalAcik(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <TopNav
        aktifBolum={aktifBolum}
        onBolumSec={bolumSec}
        onYeniSoruAc={yeniSoruAc}
        bankaSayisi={banka.length}
        incelemeSayisi={incelemeSorulari.length}
      />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        {bildirim && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{bildirim}</span>
            </div>
            <button
              type="button"
              onClick={() => setBildirim(null)}
              aria-label="Bildirimi kapat"
              className="rounded p-1 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={aktifBolum}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {aktifBolum === 'cikar' && (
              <BelgedenCikarPanel
                incelemeSorulari={incelemeSorulari}
                incelemeKaynagi={incelemeKaynagi}
                mevcutBanka={banka}
                onSorularCikarildi={(sorular, kaynak) => {
                  setIncelemeSorulari(sorular);
                  setIncelemeKaynagi(kaynak);
                }}
                onIncelemeGuncelle={setIncelemeSorulari}
                onBankayaKaydet={onaylananlariBankayaKaydet}
                onIncelemeTemizle={() => {
                  setIncelemeSorulari([]);
                  setIncelemeKaynagi('');
                }}
              />
            )}

            {aktifBolum === 'banka' && (
              <SoruBankasiPanel
                banka={banka}
                yuklendi={yuklendi}
                onYeniSoruAc={yeniSoruAc}
                onDuzenle={(soru) => {
                  setDuzenlenenSoru(soru);
                  setModalAcik(true);
                }}
                onSil={bankadanSil}
                onBelgeyeGit={() => setAktifBolum('cikar')}
              />
            )}

            {aktifBolum === 'yedekleme' && (
              <YedeklemePanel
                banka={banka}
                onGozdenGecirmeyeGonder={(sorular, kaynak) => {
                  setIncelemeSorulari(sorular);
                  setIncelemeKaynagi(kaynak);
                  setAktifBolum('cikar');
                  setBildirim(
                    `${sorular.length} geçerli soru gözden geçirme ekranına aktarıldı.`
                  );
                }}
              />
            )}

            {aktifBolum === 'yarisma' && (
              <section className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
                  <Trophy className="h-6 w-6" />
                </div>
                <h1 className="mt-4 text-xl font-semibold text-slate-900">
                  Yarışma Ekranı (Yakında)
                </h1>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                  Sınıf içi canlı yarışma ekranı bir sonraki sürümde eklenecek.
                  Şimdilik soru bankanızı hazırlayabilir ve yedekleyebilirsiniz.
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => setAktifBolum('banka')}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                  >
                    Soru Bankasına Dön
                  </button>
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Elle Soru Ekleme / Düzenleme Modalı */}
      {modalAcik && (
        <SoruFormModal
          key={duzenlenenSoru?.id ?? 'yeni-soru'}
          acik={modalAcik}
          baslik={duzenlenenSoru ? 'Soruyu Düzenle' : 'Yeni Soru Ekle'}
          baslangicVerisi={duzenlenenSoru}
          mevcutBanka={banka}
          mevcutKonular={mevcutKonular}
          onKapat={() => {
            setModalAcik(false);
            setDuzenlenenSoru(null);
          }}
          onKaydet={modaldanKaydet}
        />
      )}

      {/* Kaydedilmemiş Sorular Çıkış Uyarı Modalı */}
      {bekleyenHedefBolum && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cikis-uyari-baslik"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-200">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="cikis-uyari-baslik"
                  className="text-base font-semibold text-slate-900"
                >
                  Kaydedilmeyen sorular silinecek
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Gözden geçirme ekranında henüz bankaya kaydedilmemiş{' '}
                  <strong className="tabular-nums text-slate-900">
                    {incelemeSorulari.length}
                  </strong>{' '}
                  soru bulunuyor. Başka bir bölüme geçerseniz bu sorular
                  silinecektir.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setBekleyenHedefBolum(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Ekranda Kal
              </button>
              <button
                type="button"
                onClick={cikisiOnayla}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Çık ve Soruları Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
