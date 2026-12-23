import { z } from 'zod';
import { query } from '../../../../lib/db';
import { requireApprovedAccount } from '../../../../lib/session';

export async function GET(request: Request, { params }: { params: Promise<{ file:string }> }) {
  const account = await requireApprovedAccount();
  const id = z.uuid().safeParse((await params).file);
  if (!id.success) return new Response(null,{status:404});
  const [file] = await query<{ file_name:string; mime:string; bytes:Uint8Array }>(
    `SELECT f.file_name,f.mime,f.bytes FROM course_files f JOIN course_materials m ON m.id=f.material_id
     JOIN class_courses c ON c.id=m.course_id WHERE f.material_id=$1 AND m.archived_at IS NULL AND
       ((m.personal AND m.author_id=$2) OR (NOT m.personal AND (c.cohort_id=$3 OR $4::boolean)))`,
    [id.data,account.id,account.cohort_id,account.role==='super_admin']
  );
  if (!file) return new Response(null,{status:404});
  const filename = encodeURIComponent(file.file_name).replace(/['()]/g, char => '%' + char.charCodeAt(0).toString(16));
  const inline = new URL(request.url).searchParams.get('view') === 'image' && file.mime.startsWith('image/');
  return new Response(Uint8Array.from(file.bytes),{headers:{
    'Content-Type':file.mime,'Content-Disposition':inline ? 'inline' : `attachment; filename*=UTF-8''${filename}`,
    'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  }});
}
