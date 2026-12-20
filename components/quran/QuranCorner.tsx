'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { SectionGrid } from '@/components/SectionGrid';
import { MushafReader } from './MushafReader';
import { QuranIndex } from './QuranIndex';
import { QuranSearch } from './QuranSearch';
import { QuranWird } from './QuranWird';
import { QuranTasmee } from './QuranTasmee';
import { QuranHifz } from './QuranHifz';
import { TasmeeSheikh } from './TasmeeSheikh';
import { TajweedRules } from './TajweedRules';
import { TajweedQuiz } from './TajweedQuiz';
import { FriendsKhatma } from '@/components/FriendsKhatma';
import { AsmaAllah } from '@/components/AsmaAllah';
import { AsmaSifatBooks } from '@/components/AsmaSifatBooks';
import { ProphetStories } from '@/components/ProphetStories';
import { lsGet, lsSet, toAr, useQuran } from './data';
import { EgyptianRecitations } from './EgyptianRecitations';

export function QuranCorner() {
  const { data, error } = useQuran();
  const [page, setPageState] = useState<number>(() => lsGet('quran_page', 1));
  const [focus, setFocus] = useState<number | null>(null);
  const [marks, setMarks] = useState<number[]>(() => lsGet<number[]>('quran_marks', []));
  const [cmd, setCmd] = useState<{ id: string; n: number } | null>(null);

  useEffect(() => {
    lsSet('quran_page', page);
  }, [page]);

  const setPage = useCallback((p: number) => {
    setFocus(null);
    setPageState(p);
  }, []);

  const toggleMark = useCallback((i: number) => {
    setMarks((m) => {
      const n = m.includes(i) ? m.filter((x) => x !== i) : [...m, i];
      lsSet('quran_marks', n);
      return n;
    });
  }, []);

  const openAt = useCallback((p: number, idx: number | null) => {
    setPageState(p);
    setFocus(idx);
    setCmd((c) => ({ id: 'mushaf', n: (c?.n ?? 0) + 1 }));
  }, []);

  const loading = !data && !error;

  const need = (node: (d: NonNullable<typeof data>) => ReactNode) => {
    if (error) return <p className="qc-msg">تعذّر تحميل المصحف. تأكد من الاتصال وأعد المحاولة.</p>;
    if (loading || !data) return <p className="qc-msg">جارٍ تحميل المصحف…</p>;
    return node(data);
  };

  return (
    <div className="qc">
      <style>{`
        @font-face {
          font-family: 'KFGQPC Hafs';
          src: url('/fonts/hafs.18.woff2') format('woff2');
          font-display: swap;
        }
        @font-face {
          font-family: 'KFGQPC Naskh';
          src: url('/fonts/uthmantn.10.woff2') format('woff2');
          font-display: swap;
        }
        .qc-msg { text-align: center; color: #f1d77a; font-family: var(--font-ruqaa), serif; font-size: 18px; padding: 24px 0; }
        .qc-credit { text-align: center; margin: 18px 0 0; font-family: var(--font-ruqaa), serif; font-size: 13px; color: rgba(255,241,196,.5); }
        .qc-top {
          margin: 4px 0 14px; padding: 14px 16px; border-radius: 20px;
          background: linear-gradient(160deg, rgba(58,12,26,.92), rgba(26,9,15,.92));
          border: 1px solid rgba(232,194,90,.4); box-shadow: inset 0 0 0 3px rgba(232,194,90,.06);
        }
        .qc-top h3 { margin: 0 0 6px; font-family: var(--font-ruqaa), serif; font-size: 17px; color: #f1d77a; }
        .qc-top p { margin: 0; font-family: var(--font-kufi), sans-serif; font-size: 12.5px; line-height: 1.9; color: rgba(255,241,196,.8); }
        .qc-go {
          margin-top: 12px; width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 12px 14px; border-radius: 16px; border: 1px solid rgba(232,194,90,.6);
          background: linear-gradient(180deg, rgba(232,194,90,.22), rgba(232,194,90,.08));
          color: #f7ebc1; font-family: var(--font-kufi), sans-serif; font-size: 14.5px;
        }
        .qc-go b { font-family: var(--font-ruqaa), serif; font-size: 16px; color: #f1d77a; }
        .qc-go span { font-size: 12.5px; color: rgba(255,241,196,.75); }
      `}</style>

      <div className="qc-top">
        <h3>المصحف كاملًا في مكان واحد</h3>
        <p>
          اقرأ المصحف بالروايات، مع التفسير والتجويد، وخطط الختمة، والحفظ والتسميع، والفهرس والبحث.
        </p>
        <button type="button" className="qc-go" onClick={() => openAt(page, null)}>
          <b>{page > 1 ? `تابع من صفحة ${toAr(page)}` : 'ابدأ القراءة من الفاتحة'}</b>
          <span>٦٠٤ صفحات</span>
        </button>
      </div>

      <SectionGrid
        command={cmd}
        groupOrder={['المصحف', 'استماع', 'الورد والختمة', 'الحفظ والتجويد', 'تدبّر ومعرفة']}
        secs={[
          {
            id: 'mushaf',
            group: 'المصحف',
            label: 'المصحف',
            icon: '📖',
            hint: data ? `ص ${toAr(page)}` : undefined,
            render: () =>
              need((d) => (
                <MushafReader data={d} page={page} setPage={setPage} focus={focus} setFocus={setFocus} marks={marks} toggleMark={toggleMark} />
              )),
          },
          { id: 'index', group: 'المصحف', label: 'الفهرس', icon: '🗂️', hint: 'السور والأجزاء', render: () => need((d) => <QuranIndex data={d} onGo={openAt} />) },
          { id: 'search', group: 'المصحف', label: 'بحث', icon: '🔎', hint: 'في كل الآيات', render: () => need((d) => <QuranSearch data={d} onGo={openAt} />) },
          {
            id: 'marks',
            group: 'المصحف',
            label: 'علاماتي',
            icon: '🔖',
            hint: marks.length ? `${toAr(marks.length)} علامة` : undefined,
            render: () =>
              need((d) => (
                <div className="qm">
                  {marks.length === 0 && <p className="qc-msg">لا توجد علامات بعد. اضغط على أي آية في المصحف لإضافة علامة.</p>}
                  {marks.map((i) => {
                    const a = d.ayas[i];
                    return (
                      <div key={i} className="qm-row">
                        <button type="button" className="qm-main" onClick={() => openAt(a[2], i)}>
                          <span className="qm-text">{a[4]}</span>
                          <span className="qm-ref">
                            {d.suras[a[0] - 1].name} • {toAr(a[1])} • ص {toAr(a[2])}
                          </span>
                        </button>
                        <button type="button" className="qm-del" onClick={() => toggleMark(i)} aria-label="حذف العلامة">
                          ✕
                        </button>
                      </div>
                    );
                  })}
                  <style>{`
                    .qm { display: flex; flex-direction: column; gap: 8px; }
                    .qm-row { display: flex; gap: 8px; align-items: stretch; }
                    .qm-main { flex: 1; display: flex; flex-direction: column; gap: 6px; text-align: right; padding: 12px; border-radius: 16px; border: 1px solid rgba(232,194,90,.25); background: rgba(42,9,21,.78); }
                    .qm-text { font-family: 'KFGQPC Hafs', serif; font-size: 20px; line-height: 2; color: #f7ebc1; direction: rtl; }
                    .qm-ref { font-family: var(--font-kufi), sans-serif; font-size: 12.5px; color: #e8c25a; }
                    .qm-del { width: 44px; border-radius: 14px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.08); color: #f1d77a; }
                  `}</style>
                </div>
              )),
          },
          { id: 'egrec', group: 'استماع', label: 'تلاوات مختارة', icon: '🎧', hint: 'مقاطع مشهورة بأصوات القرّاء المصريين · تحميل بلا نت', render: () => <EgyptianRecitations data={data} /> },
          { id: 'wird', group: 'الورد والختمة', label: 'ورد القرآن', icon: '🗓️', hint: 'خطة الختمة', render: () => need((d) => <QuranWird data={d} currentPage={page} onOpenAt={openAt} />) },
          { id: 'fkhatma', group: 'الورد والختمة', label: 'ختمة مع الأصحاب', icon: '👥', hint: 'وزّع الأجزاء الثلاثين', render: () => <FriendsKhatma /> },
          { id: 'hifzhub', group: 'الحفظ والتجويد', label: 'الحفظ والتسميع', icon: '🧠', hint: 'خطة الحفظ · التسميع على الشيخ · التسميع الذاتي', render: () => (
            <SectionGrid
              secs={[
                { id: 'hifz', label: 'خطة الحفظ والمراجعة', icon: '🧠', hint: 'مراجعة متباعدة وتقدّمك', render: () => need((d) => <QuranHifz data={d} onGo={openAt} />) },
                { id: 'sheikh', label: 'التسميع على الشيخ', icon: '🎙️', hint: 'بالصوت', render: () => need((d) => <TasmeeSheikh data={d} />) },
                { id: 'tasmee', label: 'التسميع الذاتي', icon: '📝', hint: 'اختبر حفظك', render: () => need((d) => <QuranTasmee data={d} currentPage={page} />) },
              ]}
            />
          ) },
          { id: 'tjhub', group: 'الحفظ والتجويد', label: 'التجويد', icon: '🎓', hint: 'الأحكام بأمثلة · واختبار التجويد', render: () => (
            <SectionGrid
              secs={[
                { id: 'tajweed', label: 'أحكام التجويد', icon: '🎓', hint: 'بأمثلة من المصحف', render: () => need((d) => <TajweedRules data={d} onOpenAt={openAt} />) },
                { id: 'tjquiz', label: 'اختبار التجويد', icon: '🎯', hint: 'حدّد الحكم في موضع من المصحف', render: () => need((d) => <TajweedQuiz data={d} />) },
              ]}
            />
          ) },
          { id: 'qisas', group: 'تدبّر ومعرفة', label: 'قصص الأنبياء', icon: '📜', hint: 'من آدم إلى عيسى عليهم السلام', render: () => <ProphetStories /> },
          { id: 'asmahub', group: 'تدبّر ومعرفة', label: 'أسماء الله الحسنى', icon: '🌙', hint: 'معانيها وأدلتها وقواعد الأسماء والصفات', render: () => (
            <SectionGrid
              secs={[
                { id: 'asma99', label: 'الأسماء الحسنى', icon: '🌙', hint: 'التسعة والتسعون بمعانيها المبسّطة', render: () => <AsmaAllah /> },
                { id: 'asmabooks', label: 'قواعد الأسماء والصفات', icon: '📖', hint: 'من كتب السلف: الواسطية والتدمرية وغيرها', render: () => <AsmaSifatBooks /> },
              ]}
            />
          ) },
        ]}
      />
    </div>
  );
}
'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { SectionGrid } from '@/components/SectionGrid';
import { MushafReader } from './MushafReader';
import { QuranIndex } from './QuranIndex';
import { QuranSearch } from './QuranSearch';
import { QuranWird } from './QuranWird';
import { QuranTasmee } from './QuranTasmee';
import { QuranHifz } from './QuranHifz';
import { TasmeeSheikh } from './TasmeeSheikh';
import { TajweedRules } from './TajweedRules';
import { TajweedQuiz } from './TajweedQuiz';
import { FriendsKhatma } from '@/components/FriendsKhatma';
import { AsmaAllah } from '@/components/AsmaAllah';
import { AsmaSifatBooks } from '@/components/AsmaSifatBooks';
import { ProphetStories } from '@/components/ProphetStories';
import { lsGet, lsSet, toAr, useQuran } from './data';
import { EgyptianRecitations } from './EgyptianRecitations';

export function QuranCorner() {
  const { data, error } = useQuran();
  const [page, setPageState] = useState<number>(() => lsGet('quran_page', 1));
  const [focus, setFocus] = useState<number | null>(null);
  const [marks, setMarks] = useState<number[]>(() => lsGet<number[]>('quran_marks', []));
  const [cmd, setCmd] = useState<{ id: string; n: number } | null>(null);

  useEffect(() => {
    lsSet('quran_page', page);
  }, [page]);

  const setPage = useCallback((p: number) => {
    setFocus(null);
    setPageState(p);
  }, []);

  const toggleMark = useCallback((i: number) => {
    setMarks((m) => {
      const n = m.includes(i) ? m.filter((x) => x !== i) : [...m, i];
      lsSet('quran_marks', n);
      return n;
    });
  }, []);

  const openAt = useCallback((p: number, idx: number | null) => {
    setPageState(p);
    setFocus(idx);
    setCmd((c) => ({ id: 'mushaf', n: (c?.n ?? 0) + 1 }));
  }, []);

  const loading = !data && !error;

  const need = (node: (d: NonNullable<typeof data>) => ReactNode) => {
    if (error) return <p className="qc-msg">تعذّر تحميل المصحف. تأكد من الاتصال وأعد المحاولة.</p>;
    if (loading || !data) return <p className="qc-msg">جارٍ تحميل المصحف…</p>;
    return node(data);
  };

  return (
    <div className="qc">
      <style>{`
        @font-face {
          font-family: 'KFGQPC Hafs';
          src: url('/fonts/hafs.18.woff2') format('woff2');
          font-display: swap;
        }
        @font-face {
          font-family: 'KFGQPC Naskh';
          src: url('/fonts/uthmantn.10.woff2') format('woff2');
          font-display: swap;
        }
        .qc-msg { text-align: center; color: #f1d77a; font-family: var(--font-ruqaa), serif; font-size: 18px; padding: 24px 0; }
        .qc-credit { text-align: center; margin: 18px 0 0; font-family: var(--font-ruqaa), serif; font-size: 13px; color: rgba(255,241,196,.5); }
        .qc-top {
          margin: 4px 0 14px; padding: 14px 16px; border-radius: 20px;
          background: linear-gradient(160deg, rgba(58,12,26,.92), rgba(26,9,15,.92));
          border: 1px solid rgba(232,194,90,.4); box-shadow: inset 0 0 0 3px rgba(232,194,90,.06);
        }
        .qc-top h3 { margin: 0 0 6px; font-family: var(--font-ruqaa), serif; font-size: 17px; color: #f1d77a; }
        .qc-top p { margin: 0; font-family: var(--font-kufi), sans-serif; font-size: 12.5px; line-height: 1.9; color: rgba(255,241,196,.8); }
        .qc-go {
          margin-top: 12px; width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 12px 14px; border-radius: 16px; border: 1px solid rgba(232,194,90,.6);
          background: linear-gradient(180deg, rgba(232,194,90,.22), rgba(232,194,90,.08));
          color: #f7ebc1; font-family: var(--font-kufi), sans-serif; font-size: 14.5px;
        }
        .qc-go b { font-family: var(--font-ruqaa), serif; font-size: 16px; color: #f1d77a; }
        .qc-go span { font-size: 12.5px; color: rgba(255,241,196,.75); }
      `}</style>

      <div className="qc-top">
        <h3>المصحف كاملًا في مكان واحد</h3>
        <p>
          اقرأ المصحف بالروايات، مع التفسير والتجويد، وخطط الختمة، والحفظ والتسميع، والفهرس والبحث.
        </p>
        <button type="button" className="qc-go" onClick={() => openAt(page, null)}>
          <b>{page > 1 ? `تابع من صفحة ${toAr(page)}` : 'ابدأ القراءة من الفاتحة'}</b>
          <span>٦٠٤ صفحات</span>
        </button>
      </div>

      <SectionGrid
        command={cmd}
        groupOrder={['المصحف', 'استماع', 'الورد والختمة', 'الحفظ والتجويد', 'تدبّر ومعرفة']}
        secs={[
          {
            id: 'mushaf',
            group: 'المصحف',
            label: 'المصحف',
            icon: '📖',
            hint: data ? `ص ${toAr(page)}` : undefined,
            render: () =>
              need((d) => (
                <MushafReader data={d} page={page} setPage={setPage} focus={focus} setFocus={setFocus} marks={marks} toggleMark={toggleMark} />
              )),
          },
          { id: 'index', group: 'المصحف', label: 'الفهرس', icon: '🗂️', hint: 'السور والأجزاء', render: () => need((d) => <QuranIndex data={d} onGo={openAt} />) },
          { id: 'search', group: 'المصحف', label: 'بحث', icon: '🔎', hint: 'في كل الآيات', render: () => need((d) => <QuranSearch data={d} onGo={openAt} />) },
          {
            id: 'marks',
            group: 'المصحف',
            label: 'علاماتي',
            icon: '🔖',
            hint: marks.length ? `${toAr(marks.length)} علامة` : undefined,
            render: () =>
              need((d) => (
                <div className="qm">
                  {marks.length === 0 && <p className="qc-msg">لا توجد علامات بعد. اضغط على أي آية في المصحف لإضافة علامة.</p>}
                  {marks.map((i) => {
                    const a = d.ayas[i];
                    return (
                      <div key={i} className="qm-row">
                        <button type="button" className="qm-main" onClick={() => openAt(a[2], i)}>
                          <span className="qm-text">{a[4]}</span>
                          <span className="qm-ref">
                            {d.suras[a[0] - 1].name} • {toAr(a[1])} • ص {toAr(a[2])}
                          </span>
                        </button>
                        <button type="button" className="qm-del" onClick={() => toggleMark(i)} aria-label="حذف العلامة">
                          ✕
                        </button>
                      </div>
                    );
                  })}
                  <style>{`
                    .qm { display: flex; flex-direction: column; gap: 8px; }
                    .qm-row { display: flex; gap: 8px; align-items: stretch; }
                    .qm-main { flex: 1; display: flex; flex-direction: column; gap: 6px; text-align: right; padding: 12px; border-radius: 16px; border: 1px solid rgba(232,194,90,.25); background: rgba(42,9,21,.78); }
                    .qm-text { font-family: 'KFGQPC Hafs', serif; font-size: 20px; line-height: 2; color: #f7ebc1; direction: rtl; }
                    .qm-ref { font-family: var(--font-kufi), sans-serif; font-size: 12.5px; color: #e8c25a; }
                    .qm-del { width: 44px; border-radius: 14px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.08); color: #f1d77a; }
                  `}</style>
                </div>
              )),
          },
          { id: 'egrec', group: 'استماع', label: 'تلاوات مصرية', icon: '🎧', hint: 'مقاطع مختارة · تحميل بلا نت', render: () => <EgyptianRecitations data={data} /> },
          { id: 'wird', group: 'الورد والختمة', label: 'ورد القرآن', icon: '🗓️', hint: 'خطة الختمة', render: () => need((d) => <QuranWird data={d} currentPage={page} onOpenAt={openAt} />) },
          { id: 'fkhatma', group: 'الورد والختمة', label: 'ختمة مع الأصحاب', icon: '👥', hint: 'وزّع الأجزاء الثلاثين', render: () => <FriendsKhatma /> },
          { id: 'hifzhub', group: 'الحفظ والتجويد', label: 'الحفظ والتسميع', icon: '🧠', hint: 'خطة الحفظ · التسميع على الشيخ · التسميع الذاتي', render: () => (
            <SectionGrid
              secs={[
                { id: 'hifz', label: 'خطة الحفظ والمراجعة', icon: '🧠', hint: 'مراجعة متباعدة وتقدّمك', render: () => need((d) => <QuranHifz data={d} onGo={openAt} />) },
                { id: 'sheikh', label: 'التسميع على الشيخ', icon: '🎙️', hint: 'بالصوت', render: () => need((d) => <TasmeeSheikh data={d} />) },
                { id: 'tasmee', label: 'التسميع الذاتي', icon: '📝', hint: 'اختبر حفظك', render: () => need((d) => <QuranTasmee data={d} currentPage={page} />) },
              ]}
            />
          ) },
          { id: 'tjhub', group: 'الحفظ والتجويد', label: 'التجويد', icon: '🎓', hint: 'الأحكام بأمثلة · واختبار التجويد', render: () => (
            <SectionGrid
              secs={[
                { id: 'tajweed', label: 'أحكام التجويد', icon: '🎓', hint: 'بأمثلة من المصحف', render: () => need((d) => <TajweedRules data={d} onOpenAt={openAt} />) },
                { id: 'tjquiz', label: 'اختبار التجويد', icon: '🎯', hint: 'حدّد الحكم في موضع من المصحف', render: () => need((d) => <TajweedQuiz data={d} />) },
              ]}
            />
          ) },
          { id: 'qisas', group: 'تدبّر ومعرفة', label: 'قصص الأنبياء', icon: '📜', hint: 'من آدم إلى عيسى عليهم السلام', render: () => <ProphetStories /> },
          { id: 'asmahub', group: 'تدبّر ومعرفة', label: 'أسماء الله الحسنى', icon: '🌙', hint: 'معانيها وأدلتها وقواعد الأسماء والصفات', render: () => (
            <SectionGrid
              secs={[
                { id: 'asma99', label: 'الأسماء الحسنى', icon: '🌙', hint: 'التسعة والتسعون بمعانيها المبسّطة', render: () => <AsmaAllah /> },
                { id: 'asmabooks', label: 'قواعد الأسماء والصفات', icon: '📖', hint: 'من كتب السلف: الواسطية والتدمرية وغيرها', render: () => <AsmaSifatBooks /> },
              ]}
            />
          ) },
        ]}
      />
    </div>
  );
}
