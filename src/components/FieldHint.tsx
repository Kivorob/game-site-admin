import { useState, useRef, useEffect } from 'react';

interface FieldHintProps {
  text: string;
}

export function FieldHint({ text }: FieldHintProps) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!visible) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setVisible(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [visible]);

  return (
    <span
      ref={ref}
      className="field-hint"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onClick={(e) => { e.preventDefault(); setVisible((v) => !v); }}
      role="button"
      tabIndex={0}
      title={text}
      aria-label="Подсказка"
    >
      <span className="field-hint-icon">?</span>
      {visible && (
        <span className="field-hint-tooltip" role="tooltip">
          {text}
        </span>
      )}
    </span>
  );
}
