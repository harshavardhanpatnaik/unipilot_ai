import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  disabled = false,
  className = '',
  name,
  'aria-label': ariaLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const selectRef = useRef(null);
  const optionsRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (selectRef.current && !selectRef.current.contains(event.target)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && optionsRef.current) {
      const highlighted = optionsRef.current.querySelector('[data-highlighted]');
      if (highlighted) {
        highlighted.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

  const handleKeyDown = (e) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => Math.min(prev + 1, options.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => Math.max(prev - 1, -1));
        break;
      case 'Enter':
      case ' ':
        if (highlightedIndex >= 0) {
          e.preventDefault();
          onChange(options[highlightedIndex].id);
          setIsOpen(false);
          setHighlightedIndex(-1);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      case 'Tab':
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      default:
        break;
    }
  };

  const handleOptionClick = (optionId) => {
    onChange(optionId);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const selectedOption = options.find((o) => o.id === value) || { name: '', tag: '' };

  return (
    <div
      ref={selectRef}
      className={`relative ${className}`}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className="w-full bg-cloud-offwhite/70 border border-cloud-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-cobalt-950 focus:outline-none focus:ring-2 focus:ring-tangerine-500 focus:bg-white transition font-inter flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedOption.name && (
            <>
              <span className="truncate">{selectedOption.name}</span>
              {selectedOption.tag && (
                <span className="text-tangerine-500 text-xs font-medium whitespace-nowrap">({selectedOption.tag})</span>
              )}
            </>
          )}
          {!selectedOption.name && (
            <span className="text-slate-400">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={`w-3 h-3 text-slate-500 transition-transform flex-shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && !disabled && (
        <ul
          ref={optionsRef}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute z-50 mt-1.5 w-full max-h-60 overflow-auto bg-white border border-cloud-border rounded-xl shadow-lg py-1.5"
        >
          {options.map((option, index) => (
            <li
              key={option.id}
              role="option"
              aria-selected={option.id === value}
              data-highlighted={index === highlightedIndex}
              onClick={() => handleOptionClick(option.id)}
              onMouseEnter={() => setHighlightedIndex(index)}
              className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold font-inter cursor-pointer transition-colors ${
                option.id === value
                  ? 'bg-tangerine-50 text-tangerine-600'
                  : index === highlightedIndex
                  ? 'bg-slate-50 text-cobalt-950'
                  : 'text-cobalt-950 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="truncate">{option.name}</span>
                {option.tag && (
                  <span className="text-tangerine-500 text-xs font-medium whitespace-nowrap">({option.tag})</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default CustomSelect;