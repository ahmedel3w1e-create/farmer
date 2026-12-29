import { getStore } from '@netlify/blobs';
import { timingSafeEqual } from 'node:crypto';

const json = (data, status = 200) => Response.json(data, { status, headers: {'Cache-Control':'no-store'} });
const validId = id => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
const validName = name => typeof name === 'string' && name.trim().length > 0 && name.length <= 240;
const chunkSize = 2 * 1024 * 1024;
function allowed(req) {
  const expected = Buffer.from(process.env.RIWAQ_ADMIN_PASSWORD || '');
  const given = Buffer.from(req.headers.get('x-riwaq-password') || '');
  return expected.length > 0 && expected.length === given.length && timingSafeEqual(expected, given);
}
export default async function handler(req) {
  const store = getStore({name:'riwaq-library', consistency:'strong'});
  const url = new URL(req.url);
  try {
    if (req.method === 'GET') {
      const id = url.searchParams.get('id');
      if (id) {
        const part = Number(url.searchParams.get('part'));
        if (!validId(id) || !Number.isInteger(part) || part < 0 || part >= 50) return json({error:'طلب غير صالح'},400);
        const record = await store.get('records/'+id, {type:'json'});
        if (!record || record.type !== 'file' || part >= record.parts) return json({error:'الملف غير موجود'},404);
        const data = await store.get('chunks/'+id+'/'+part, {type:'arrayBuffer'});
        return data === null ? json({error:'الجزء غير موجود'},404) : new Response(data,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'no-store'}});
      }
      const {blobs} = await store.list({prefix:'records/'});
      const records = await Promise.all(blobs.map(b => store.get(b.key,{type:'json'})));
      return json(records.filter(Boolean));
    }
    if (req.method !== 'POST') return json({error:'طريقة غير متاحة'},405);
    if (!allowed(req)) return json({error:'كلمة المرور غير صحيحة أو لم تُضبط على الخادم'},401);
    const op = url.searchParams.get('op');
    if (op === 'verify') return json({ok:true});
    if (op === 'chunk') {
      const id = url.searchParams.get('id'), part = Number(url.searchParams.get('part'));
      if (!validId(id) || !Number.isInteger(part) || part < 0 || part >= 50) return json({error:'طلب غير صالح'},400);
      const data = await req.arrayBuffer();
      if (!data.byteLength || data.byteLength > chunkSize) return json({error:'حجم الجزء غير صالح'},400);
      if (part === 0 && Buffer.from(data).subarray(0,1024).indexOf('%PDF-') < 0) return json({error:'الملف ليس PDF'},400);
      if (await store.getMetadata('records/'+id)) return json({error:'الملف موجود بالفعل'},409);
      await store.set('chunks/'+id+'/'+part,data);
      return json({ok:true});
    }
    const body = await req.json();
    if (!validId(body.id) || !validName(body.name)) return json({error:'بيانات غير صالحة'},400);
    if (await store.getMetadata('records/'+body.id)) return json({error:'العنصر موجود بالفعل'},409);
    if (op === 'subject') {
      await store.setJSON('records/'+body.id,{type:'subject',id:body.id,name:body.name.trim(),created:Date.now()});
      return json({ok:true});
    }
    if (op === 'finish') {
      if (typeof body.subject !== 'string' || !/^[a-z0-9-]{1,40}$/.test(body.subject) ||
          !Number.isInteger(body.parts) || body.parts < 1 || body.parts > 50) return json({error:'بيانات غير صالحة'},400);
      for (let i=0;i<body.parts;i++) if (!await store.getMetadata('chunks/'+body.id+'/'+i)) return json({error:'الرفع غير مكتمل'},400);
      await store.setJSON('records/'+body.id,{type:'file',id:body.id,name:body.name.trim(),subject:body.subject,parts:body.parts,created:Date.now()});
      return json({ok:true});
    }
    return json({error:'طلب غير صالح'},400);
  } catch {
    return json({error:'تعذر إتمام الطلب. حاول مرة أخرى.'},500);
  }
}
