"use client";
import { useEffect } from "react";
import { applyPaletteToDocument, readStoredPalette } from "../../lib/palettes";
export function ExamTheme() {
  useEffect(() => {
    applyPaletteToDocument(readStoredPalette());
  }, []);
  return null;
}
