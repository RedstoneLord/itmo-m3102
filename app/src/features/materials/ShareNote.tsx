import { Check, Link2 } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from '../../components/ui/IconButton';
import { noteLink } from './LessonHits';

/**
 * Ссылка на конспект для чата — общая (/go/, public/go/index.html): у каждого откроется та версия сайта, которой он
 * пользуется, а у нового человека — эта. На телефоне — системное окно «Поделиться».
 */
export function ShareNote({ id, title }: { id: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${new URL('./go/', document.baseURI).href}#${encodeURI(noteLink(id))}`;
    try {
      if ('share' in navigator && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Окно «Поделиться» закрыли — это не ошибка
    }
  };
  return <IconButton icon={copied ? Check : Link2} label={copied ? 'Ссылка скопирована' : 'Поделиться ссылкой'} onClick={() => void share()} />;
}
