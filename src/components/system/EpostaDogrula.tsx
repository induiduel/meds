import React from 'react';
import { LogOut, Mail, Ticket, Loader2 } from 'lucide-react';
import { davetKoduGir, sendAuthCode, verifyAuthCode } from '../../services/auth';
import '../../styles/v15/ek15.css';

/**
 * E-posta doğrulama ekranı (2026-12-04, kullanıcı kararı): oturum açık ama e-postası doğrulanmamış hesap siteye girmez,
 * bu ekranı görür. İki yol: davetiye kodu (sunucu .env MEDS_DAVET_KODU) ya da e-postaya gelen 6 haneli kod.
 * Doğrulanınca sayfa yenilenir; sunucu kapısı (erisimKapisi.ts) aynı hesaba veriyi açar.
 */
export default function EpostaDogrula({ email, onLogout }: { email: string; onLogout: () => void }) {
  const [davet, setDavet] = React.useState('');
  const [kod, setKod] = React.useState('');
  const [kodGitti, setKodGitti] = React.useState(false);
  const [mesgul, setMesgul] = React.useState<'' | 'davet' | 'gonder' | 'kod'>('');
  const [hata, setHata] = React.useState<string | null>(null);
  const [bilgi, setBilgi] = React.useState<string | null>(null);

  const calis = async (ne: 'davet' | 'gonder' | 'kod', is: () => Promise<void>) => {
    setMesgul(ne); setHata(null); setBilgi(null);
    try { await is(); }
    catch (e: any) { setHata(String(e?.message || 'İşlem yapılamadı. Tekrar dene.')); }
    finally { setMesgul(''); }
  };
  const tamam = () => window.location.reload();

  const davetGonder = (e: React.FormEvent) => {
    e.preventDefault();
    void calis('davet', async () => { await davetKoduGir(davet); tamam(); });
  };
  const kodIste = () => void calis('gonder', async () => { setBilgi(await sendAuthCode(email, 'giris')); setKodGitti(true); });
  const kodDogrula = (e: React.FormEvent) => {
    e.preventDefault();
    void calis('kod', async () => { await verifyAuthCode(email, kod, 'giris'); tamam(); });
  };

  const girdi = 'w-full h-11 px-3 rounded-xl border border-line bg-canvas text-md text-ink outline-none focus:border-ink-2';
  const dugme = 'h-11 px-4 rounded-xl font-semibold text-md inline-flex items-center justify-center gap-2 disabled:opacity-60';

  return (
    <div className="min-h-dvh w-full bg-canvas text-ink flex items-center justify-center p-4 font-sans antialiased" role="main">
      <div className="max-w-[460px] w-full bg-white border border-line rounded-2xl p-6 sm:p-8 flex flex-col gap-4">
        <div className="flex flex-col items-center text-center gap-2">
          <span className="w-12 h-12 rounded-2xl bg-canvas border border-line text-ink-2 flex items-center justify-center">
            <Mail className="w-6 h-6" aria-hidden />
          </span>
          <h1 className="m-0 font-display font-bold text-2xl tracking-[-0.02em]">E-postanı doğrula</h1>
          <p className="m-0 text-md text-ink-2">
            Siteye girmek için <b className="break-all">{email}</b> adresinin doğrulanması gerekiyor.
          </p>
        </div>

        <form onSubmit={davetGonder} className="flex flex-col gap-2">
          <label htmlFor="dg-davet" className="text-sm font-semibold text-ink-2">Davetiye kodun varsa</label>
          <div className="flex gap-2">
            <input id="dg-davet" className={girdi} value={davet} onChange={(e) => setDavet(e.target.value)} autoComplete="off" placeholder="Davetiye kodu" />
            <button type="submit" className={`${dugme} bg-ink text-white`} disabled={!davet.trim() || !!mesgul}>
              {mesgul === 'davet' ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Ticket className="w-4 h-4" aria-hidden />} Onayla
            </button>
          </div>
        </form>

        <div className="flex items-center gap-3 text-sm text-ink-2"><span className="h-px flex-1 bg-line" />ya da<span className="h-px flex-1 bg-line" /></div>

        {!kodGitti ? (
          <button type="button" className={`${dugme} border border-line bg-white text-ink`} onClick={kodIste} disabled={!!mesgul}>
            {mesgul === 'gonder' ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Mail className="w-4 h-4" aria-hidden />} E-postama kod gönder
          </button>
        ) : (
          <form onSubmit={kodDogrula} className="flex flex-col gap-2">
            <label htmlFor="dg-kod" className="text-sm font-semibold text-ink-2">E-postana gelen 6 haneli kod</label>
            <div className="flex gap-2">
              <input id="dg-kod" className={girdi} value={kod} onChange={(e) => setKod(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="000000" />
              <button type="submit" className={`${dugme} bg-ink text-white`} disabled={kod.length !== 6 || !!mesgul}>
                {mesgul === 'kod' ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : null} Doğrula
              </button>
            </div>
            <button type="button" className="self-start text-sm text-ink-2 underline" onClick={kodIste} disabled={!!mesgul}>Kodu yeniden gönder</button>
          </form>
        )}

        {hata && <p className="m-0 text-sm" style={{ color: "var(--color-bad-text)" }} role="alert">{hata}</p>}
        {bilgi && !hata && <p className="m-0 text-sm text-ink-2" role="status">{bilgi}</p>}

        <button type="button" className="self-center inline-flex items-center gap-2 text-sm text-ink-2 mt-1" onClick={onLogout}>
          <LogOut className="w-4 h-4" aria-hidden /> Çıkış yap
        </button>
      </div>
    </div>
  );
}
