import { z } from 'zod';

const coordinate = z.number().min(0).max(1);
const point = z.object({ x:coordinate, y:coordinate });
export const diagramMarks = z.array(z.discriminatedUnion('kind', [
  z.object({ kind:z.enum(['pen','highlight']), points:z.array(point).min(1).max(500) }),
  z.object({ kind:z.literal('label'), point, text:z.string().trim().min(1).max(80) }),
])).max(100);

export type Mark = z.infer<typeof diagramMarks>[number];
