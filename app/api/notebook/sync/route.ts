import { z } from 'zod';
import { currentAccount } from '../../../../lib/session';
import { query, transaction } from '../../../../lib/db';

const CHUNK = 524288;
const MAX = 40 * 1024 * 1024;
const QUOTA = 250 * 1024 * 1024;
const Key = z.string().min(1).max(500);
const Id = z.uuid();
const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' };
const response = (data: object, status = 200) => Response.json(data,{status,headers});
const enabled = () => process.env.NOTEBOOK_SYNC_ENABLED === '1';
const sameOrigin = (request: Request) => request.headers.get('origin') === new URL(request.url).origin;
type Meta = { document_key: string; title: string; kind: string; revision: number; bytes: number; updated_at: string };

export async function GET(request: Request) {
  const account=await currentAccount();
  if (!account || account.approval_status!=='approved') return response({error:'Sign in again.'},401);
  if (!enabled()) return response({enabled:false,documents:[]});
  const params=new URL(request.url).searchParams;
  const key=params.get('key');
  if (!key) {
    const documents=await query<Meta>('SELECT document_key,title,kind,revision,octet_length(content) AS bytes,updated_at::text FROM notebook_sync_documents WHERE owner_id=$1 ORDER BY updated_at DESC LIMIT 500',[account.id]);
    return response({enabled:true,documents});
  }
  if (!Key.safeParse(key).success) return response({error:'Invalid key.'},400);
  const part=params.get('part');
  if (part===null) {
    const [document]=await query<Meta>('SELECT document_key,title,kind,revision,octet_length(content) AS bytes,updated_at::text FROM notebook_sync_documents WHERE owner_id=$1 AND document_key=$2',[account.id,key]);
    return response({enabled:true,document:document || null});
  }
  const index=Number(part),revision=Number(params.get('revision'));
  if (!Number.isInteger(index)||index<0||index>=80||!Number.isInteger(revision)||revision<1) return response({error:'Invalid part or revision.'},400);
  const [item]=await query<{content:Uint8Array}>(
    'SELECT substring(content from $4 for $5) AS content FROM notebook_sync_documents WHERE owner_id=$1 AND document_key=$2 AND revision=$3 AND octet_length(content)>=$4',
    [account.id,key,revision,index*CHUNK+1,CHUNK]);
  if (!item) return response({error:'Snapshot unavailable or changed.'},409);
  return new Response(Uint8Array.from(item.content),{headers:{...headers,'Content-Type':'application/octet-stream'}});
}

export async function PUT(request: Request) {
  const account=await currentAccount();
  if(!account||account.approval_status!=='approved')return response({error:'Sign in again.'},401);
  if(!enabled())return response({error:'Cloud notebook sync is not enabled.'},503);
  if(!sameOrigin(request)||request.headers.get('content-type')!=='application/octet-stream')return response({error:'Invalid origin or type.'},403);
  const params=new URL(request.url).searchParams,key=Key.safeParse(params.get('key')),upload=Id.safeParse(params.get('upload')),part=Number(params.get('part'));
  if(!key.success||!upload.success||params.get('part')===null||!Number.isInteger(part)||part<0||part>=80)return response({error:'Invalid upload.'},400);
  const reader=request.body?.getReader();if(!reader)return response({error:'Missing chunk.'},400);
  const buffers:Uint8Array[]=[];let size=0;
  while(true){
    const x=await reader.read();if(x.done)break;
    size+=x.value.byteLength;if(size>CHUNK){await reader.cancel();return response({error:'Chunk too large.'},413);}
    buffers.push(x.value);
  }
  if(!size)return response({error:'Empty chunk.'},400);
  const result=await transaction(async run=>{
    await run('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[account.id]);
    await run('DELETE FROM notebook_sync_chunks WHERE owner_id=$1 AND expires_at<now()',[account.id]);
    const [usage]=await run<{bytes:number}>('SELECT coalesce(sum(octet_length(content)),0)::integer AS bytes FROM notebook_sync_chunks WHERE owner_id=$1 AND NOT(upload_id=$2 AND part=$3)',[account.id,upload.data,part]);
    if(usage.bytes+size>MAX*2)return false;
    const rows=await run<{part:number}>(
      "INSERT INTO notebook_sync_chunks(owner_id,upload_id,document_key,part,content) VALUES($1,$2,$3,$4,$5) ON CONFLICT(owner_id,upload_id,part) DO UPDATE SET content=excluded.content,expires_at=now()+interval '1 day' WHERE notebook_sync_chunks.document_key=excluded.document_key RETURNING part",
      [account.id,upload.data,key.data,part,Buffer.concat(buffers)]);
    return rows.length===1;
  });
  return result?response({saved:true}):response({error:'Temporary storage limit reached or upload key mismatch.'},409);
}

const Manifest=z.object({key:Key,upload:Id,count:z.number().int().min(1).max(80),bytes:z.number().int().min(1).max(MAX),expectedRevision:z.number().int().min(0).max(2147483646),title:z.string().min(1).max(240),kind:z.enum(['lecture','minutes','case'])});
export async function POST(request:Request) {
  const account=await currentAccount();
  if(!account||account.approval_status!=='approved')return response({error:'Sign in again.'},401);
  if(!enabled())return response({error:'Cloud notebook sync is not enabled.'},503);
  if(!sameOrigin(request)||!request.headers.get('content-type')?.startsWith('application/json'))return response({error:'Invalid origin or type.'},403);
  if(Number(request.headers.get('content-length')||0)>4096)return response({error:'Manifest too large.'},413);
  const reader=request.body?.getReader();if(!reader)return response({error:'Missing manifest.'},400);
  const buffers:Uint8Array[]=[];let bytes=0;
  while(true){const x=await reader.read();if(x.done)break;bytes+=x.value.byteLength;if(bytes>4096){await reader.cancel();return response({error:'Manifest too large.'},413);}buffers.push(x.value);}
  let input:unknown;
  try{input=JSON.parse(Buffer.concat(buffers).toString('utf8'));}catch{return response({error:'Malformed manifest.'},400);}
  const parsed=Manifest.safeParse(input);
  if(!parsed.success)return response({error:'Invalid snapshot manifest.'},400);
  const m=parsed.data;
  return transaction(async run=>{
    await run('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[account.id]);
    const [prior]=await run<{revision:number}>('SELECT revision FROM notebook_sync_documents WHERE owner_id=$1 AND document_key=$2',[account.id,m.key]);
    const actual=prior?.revision||0;
    if(actual!==m.expectedRevision)return response({error:'Cloud version changed; local copy retained.',revision:actual},409);
    const [parts]=await run<{count:number;bytes:number;low:number;high:number}>(
      'SELECT count(*)::integer AS count,coalesce(sum(octet_length(content)),0)::integer AS bytes,min(part) AS low,max(part) AS high FROM notebook_sync_chunks WHERE owner_id=$1 AND upload_id=$2 AND document_key=$3 AND expires_at>now()',
      [account.id,m.upload,m.key]);
    if(parts.count!==m.count||parts.bytes!==m.bytes||parts.low!==0||parts.high!==m.count-1)return response({error:'Incomplete upload; local copy retained.'},400);
    const [usage]=await run<{bytes:number;count:number}>('SELECT coalesce(sum(octet_length(content)),0)::integer AS bytes,count(*)::integer AS count FROM notebook_sync_documents WHERE owner_id=$1 AND document_key<>$2',[account.id,m.key]);
    if(usage.bytes+m.bytes>QUOTA||usage.count>=500)return response({error:'Private cloud notebook storage limit reached.'},413);
    await run(
      "INSERT INTO notebook_sync_documents(owner_id,document_key,title,kind,revision,content) SELECT $1,$3,$4,$5,$6,string_agg(content,''::bytea ORDER BY part) FROM notebook_sync_chunks WHERE owner_id=$1 AND upload_id=$2 AND document_key=$3 AND expires_at>now() ON CONFLICT(owner_id,document_key) DO UPDATE SET title=excluded.title,kind=excluded.kind,revision=excluded.revision,content=excluded.content,updated_at=now()",
      [account.id,m.upload,m.key,m.title,m.kind,actual+1]);
    await run('DELETE FROM notebook_sync_chunks WHERE owner_id=$1 AND upload_id=$2',[account.id,m.upload]);
    return response({revision:actual+1});
  });
}
