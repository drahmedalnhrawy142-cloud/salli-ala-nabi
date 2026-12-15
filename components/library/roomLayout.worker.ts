/// <reference lib="webworker" />

/**
 * تخطيط قاعة المكتبة خارج الخيط الرئيسي.
 * يجمع الكتب حسب الفن، ويختار أول (spines) كتاب لكل خزانة، فيبقى على الخيط الرئيسي الرسم فقط،
 * ولا يهم حجم المكتبة: 500 كتاب أو 5000 كلهم يمرون من هنا مرة واحدة عند تحميل الفهرس.
 */

export type RoomLayoutInput = {
  books: { id: string; title: string; author: string; cat: string }[];
  spines: number;
};

export type RoomBay = { cat: string; ids: string[]; count: number };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (e: MessageEvent<RoomLayoutInput>) => {
  const { books, spines } = e.data;
  const order: string[] = [];
  const map = new Map<string, string[]>();
  for (const b of books) {
    let ids = map.get(b.cat);
    if (!ids) {
      ids = [];
      map.set(b.cat, ids);
      order.push(b.cat);
    }
    ids.push(b.id);
  }
  const bays: RoomBay[] = order.map((cat) => {
    const ids = map.get(cat)!;
    return { cat, ids: ids.slice(0, spines), count: ids.length };
  });
  ctx.postMessage(bays);
};
