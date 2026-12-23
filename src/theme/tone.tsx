/**
 * The colour family of the section a page belongs to (Курс is blue, Тест amber…), so the student
 * always sees where they are. `Screen` provides it; shared components read it with `useTone`.
 */
import React, { createContext, useContext } from 'react';
import { sectionTones, type SectionTone, type ToneName } from './tokens';

const ToneContext = createContext<SectionTone>(sectionTones.home);

export function ToneProvider({ name, children }: { name: ToneName; children?: React.ReactNode }) {
  return <ToneContext.Provider value={sectionTones[name]}>{children}</ToneContext.Provider>;
}

export const useTone = (): SectionTone => useContext(ToneContext);
