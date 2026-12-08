import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./Select.css";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  /** Текст, когда значение не выбрано. */
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Выпадающий выбор вместо нативного <select>: popup рисует вебвью и
 * не подчиняется CSS-теме, поэтому список рисуется своим.
 */
export default function Select({
  value,
  options,
  onChange,
  placeholder = "—",
  ariaLabel,
  className,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [flipUp, setFlipUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLButtonElement>(null);

  const selected = options.find((option) => option.value === value);

  // Закрытие по клику вне.
  useEffect(() => {
    if (!isOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [isOpen]);

  // Внизу экрана список открывается вверх, чтобы не обрезаться.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const rect = controlRef.current?.getBoundingClientRect();
    if (rect && window.innerHeight - rect.bottom < 170) setFlipUp(true);
    else setFlipUp(false);
  }, [isOpen]);

  const toggle = () => {
    setIsOpen((open) => !open);
    if (!isOpen) controlRef.current?.focus();
  };

  return (
    <div
      className={`select${className ? ` ${className}` : ""}`}
      ref={rootRef}
      // Escape закрывает только список: всплытие останавливается, чтобы
      // документ-обработчик не закрыл диалог/панель настроек.
      onKeyDown={(e) => {
        if (e.key === "Escape" && isOpen) {
          e.stopPropagation();
          setIsOpen(false);
        }
      }}
    >
      <button
        type="button"
        className="select__control"
        ref={controlRef}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={toggle}
      >
        <span className="select__value">{selected?.label ?? placeholder}</span>
        <span className="select__caret" aria-hidden="true">
          ▾
        </span>
      </button>

      {isOpen && (
        <ul
          className={`select__menu${flipUp ? " select__menu--up" : ""}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={`select__option${
                  option.value === value ? " is-selected" : ""
                }`}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
