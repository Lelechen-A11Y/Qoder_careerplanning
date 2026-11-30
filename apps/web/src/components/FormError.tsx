import { TriangleAlert } from 'lucide-react';

export default function FormError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return <p id={id} role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-rose-300/25 bg-rose-400/10 px-4 py-3 text-xs leading-6 text-rose-200"><TriangleAlert size={15} className="mt-1 shrink-0" />{message}</p>;
}
