"use client";

import { Check, Moon, Sun, X } from "lucide-react";
import { PALETTE_LIST, PALETTES, type PaletteKey } from "../../lib/palettes";

export function ThemePickerModal({
  titleId,
  paletteKey,
  onChoose,
  onClose,
}: {
  titleId: string;
  paletteKey: PaletteKey;
  onChoose: (key: PaletteKey) => void;
  onClose: () => void;
}) {
  const activePalette = PALETTES[paletteKey];

  return (
    <div
      className="ex-theme-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ex-home-theme-dialog">
        <div className="ex-home-theme-inner">
          <header className="ex-home-theme-banner">
            <div className="ex-home-theme-head">
              <div className="ex-home-theme-title-group">
                <h2 id={titleId}>Choose a theme</h2>
                <p className="ex-home-theme-desc">
                  {activePalette.name} ·{" "}
                  {activePalette.mode === "light" ? "Light" : "Dark"}
                </p>
              </div>
              <button
                type="button"
                className="ex-home-theme-close"
                onClick={onClose}
                aria-label="Close themes"
              >
                <X size={18} aria-hidden />
              </button>
            </div>
          </header>

          <div className="ex-home-theme-body">
            {(["light", "dark"] as const).map((mode) => (
              <fieldset key={mode} className="ex-home-palette-group">
                <legend>
                  <span className="ex-home-legend-ico" aria-hidden>
                    {mode === "light" ? <Sun size={15} /> : <Moon size={14} />}
                  </span>
                  {mode === "light" ? "Light themes" : "Dark themes"}
                </legend>

                <div className="ex-home-palette-options">
                  {PALETTE_LIST.filter((p) => p.mode === mode).map((p) => {
                    const selected = paletteKey === p.key;
                    return (
                      <button
                        key={p.key}
                        type="button"
                        className={`ex-home-palette-option${selected ? " is-selected" : ""}`}
                        onClick={() => onChoose(p.key)}
                        aria-pressed={selected}
                      >
                        <span
                          className="ex-home-palette-preview"
                          data-preview-mode={p.mode}
                          style={
                            {
                              "--preview-bg": p.bg,
                              "--preview-surface": p.surface,
                              "--preview-soft": p.soft,
                              "--preview-line": p.line,
                              "--preview-accent": p.accent,
                              "--preview-hero": p.hero,
                              "--preview-word": p.word,
                            } as React.CSSProperties
                          }
                          aria-hidden
                        >
                          <i className="ex-pp-pill" />
                          <i className="ex-pp-wide" />
                          <i className="ex-pp-half" />
                          <i className="ex-pp-half" />
                        </span>
                        <span className="ex-home-palette-meta">
                          <span className="ex-home-palette-name">{p.name}</span>
                          <span
                            className={`ex-home-palette-check${selected ? " is-selected" : ""}`}
                            aria-hidden
                          >
                            {selected && <Check size={12} strokeWidth={3} />}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <div className="ex-home-theme-foot">
              <button
                type="button"
                className="ex-home-theme-done"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
