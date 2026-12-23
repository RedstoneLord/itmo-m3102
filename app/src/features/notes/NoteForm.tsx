import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Dropdown, type DropdownOption } from '../../components/ui/Dropdown';
import { cn } from '../../lib/cn';
import { useSubjectsStore } from '../subjects/subjectsStore';
import paper from './paper.module.css';
import styles from './NoteForm.module.css';

export interface NoteFormValues {
  title: string;
  subjectId: string;
  content: string;
}

interface NoteFormProps {
  id: string;
  initialValues: NoteFormValues;
  onSubmit: (values: NoteFormValues) => void;
}

/**
 * Лист заметки: пишут прямо на нём, без рамок полей. Никакого форматирования, кроме обычного текста — заметка
 * не должна превращаться в редактор блоков. Разметку в духе markdown («- пункт», «# заголовок») можно писать от руки.
 */
export function NoteForm({ id, initialValues, onSubmit }: NoteFormProps) {
  const subjects = useSubjectsStore((state) => state.subjects);
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);

  const subjectOptions: DropdownOption[] = [
    { value: '', label: 'Без предмета' },
    ...subjects.map((subject) => ({ value: subject.id, label: subject.name })),
  ];

  function update<K extends keyof NoteFormValues>(key: K, value: NoteFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  // Лист растёт вместе с текстом: своя прокрутка внутри поля сдвигала бы слова с линеек
  useEffect(() => {
    const text = textRef.current;
    if (!text) return;
    text.style.height = 'auto';
    text.style.height = `${Math.ceil(text.scrollHeight / 24) * 24}px`;
  }, [values.content]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!values.title.trim()) {
      setError('Укажите название заметки.');
      return;
    }
    onSubmit(values);
  }

  return (
    <form id={id} onSubmit={handleSubmit} noValidate className={cn(paper.paper, values.subjectId && paper.squared, styles.sheet)}>
      <input
        id="note-title"
        className={cn(paper.title, styles.title)}
        value={values.title}
        placeholder="Название"
        aria-label="Название"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'note-title-error' : undefined}
        autoComplete="off"
        onChange={(event) => {
          update('title', event.target.value);
          setError('');
        }}
        onKeyDown={(event) => {
          // Enter в названии — на первую строку текста, а не «сохранить»
          if (event.key !== 'Enter' || event.metaKey || event.ctrlKey) return;
          event.preventDefault();
          textRef.current?.focus();
        }}
      />
      {error && (
        <p id="note-title-error" className={styles.error} role="alert">
          {error}
        </p>
      )}
      <textarea
        ref={textRef}
        id="note-content"
        className={cn(paper.text, styles.text)}
        value={values.content}
        placeholder="Всё, что стоит запомнить"
        aria-label="Содержание"
        onChange={(event) => update('content', event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.currentTarget.form?.requestSubmit();
        }}
      />
      <div className={styles.subject}>
        <Dropdown
          id="note-subject"
          variant="ghost"
          aria-label="Предмет"
          value={values.subjectId}
          options={subjectOptions}
          onChange={(value) => update('subjectId', value)}
        />
      </div>
    </form>
  );
}
