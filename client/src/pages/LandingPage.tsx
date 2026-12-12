import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  GraduationCap,
  HeartPulse,
  Lock,
  Mic,
  Pause,
  Send,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { PulseBridgeLogo } from '../components/PulseBridgeLogo';
import type { StudentTab } from '../components/StudentLayout';
import type { DemoRoleId } from '../types';

type MeadowMode = 'pet' | 'treat' | 'watch';
type AnimalId = 'milo' | 'luna' | 'daisy' | 'pip';

interface AnimalInteraction {
  name: string;
  petReply: string;
  treatReply: string;
  watchReply: string;
}

const ANIMAL_REACTIONS: Record<AnimalId, AnimalInteraction> = {
  milo: {
    name: 'Milo',
    petReply: 'Milo wags his golden tail happily as he bounds across “Your mind deserves”.',
    treatReply: 'Milo catches a honey-oat biscuit mid-leap!',
    watchReply: 'Milo runs playfully from word to word across “Your mind deserves”.',
  },
  daisy: {
    name: 'Daisy',
    petReply: 'Daisy twitches her velvet ears gently after hopping across “place” and “safe.”.',
    treatReply: 'Daisy nibbles a crisp clover leaf between bright bunny leaps!',
    watchReply: 'Breathe softly as Daisy hops across “place”, “safe.”, and “Explore Peaceful Meadow”.',
  },
  luna: {
    name: 'Luna',
    petReply: 'Luna stretches her paws and purrs atop “Start Private Chat”.',
    treatReply: 'Luna pounces onto “Explore Peaceful Meadow” for a warm cream treat!',
    watchReply: 'Luna leaps playfully between “Start Private Chat” and “Explore Peaceful Meadow”.',
  },
  pip: {
    name: 'Pip',
    petReply: 'Pip flutters both tiny yellow wings with a cheerful cheep.',
    treatReply: 'Pip snaps up a floating seed crumb right on “Explore Peaceful Meadow”!',
    watchReply: 'Pip hops between the sage grass and “Explore Peaceful Meadow”.',
  },
};

function playCalmChime(animal: AnimalId) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes: Record<AnimalId, number> = {
      milo: 523.25, // C5
      daisy: 587.33, // D5
      luna: 659.25, // E5
      pip: 783.99, // G5
    };
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(notes[animal], now);
    osc.frequency.exponentialRampToValueAtTime(notes[animal] * 1.25, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
    window.setTimeout(() => {
      void ctx.close();
    }, 550);
  } catch {
    // Ignore audio context restrictions
  }
}

const ROLE_PORTAL_OPTIONS: Array<{
  id: DemoRoleId;
  label: string;
  desc: string;
  icon: typeof GraduationCap;
  badgeBg: string;
  badgeText: string;
}> = [
  {
    id: 'student',
    label: 'Student',
    desc: 'Maya Lin · Wellbeing & Care Passport',
    icon: GraduationCap,
    badgeBg: 'bg-[#EBE6F8]',
    badgeText: 'text-[#7663A8]',
  },
  {
    id: 'counsellor',
    label: 'Counsellor',
    desc: 'Dr. Priya Nair · Consented referrals',
    icon: HeartPulse,
    badgeBg: 'bg-[#EAF2EB]',
    badgeText: 'text-[#4E745E]',
  },
  {
    id: 'welfare_admin',
    label: 'Welfare Admin',
    desc: 'Jordan Alvarez · Advising & alerts',
    icon: Users,
    badgeBg: 'bg-[#FFF9E6]',
    badgeText: 'text-[#5F7594]',
  },
  {
    id: 'super_admin',
    label: 'Super Admin',
    desc: 'Campus Operations · Routing & privacy',
    icon: UserCog,
    badgeBg: 'bg-[#FBEFF3]',
    badgeText: 'text-[#A34B69]',
  },
];

type FooterModalTopic = 'about' | 'privacy' | 'how' | 'resources' | 'contact' | null;

const FOOTER_MODAL_CONTENT: Record<
  Exclude<FooterModalTopic, null>,
  { title: string; subtitle: string; body: string[] }
> = {
  about: {
    title: 'About PulseBridge',
    subtitle: 'A quiet student-first bridge between feeling overwhelmed and finding support.',
    body: [
      'PulseBridge was designed around a simple belief: students should never feel watched or judged just for checking in on how they are doing.',
      'Whether you spend two calm minutes in the meadow, talk through an exam week with our private AI companion, or choose to share a 3-line Care Card, every step stays in your hands.',
    ],
  },
  privacy: {
    title: 'Privacy & Safety',
    subtitle: '100% private conversations. Consent-first sharing.',
    body: [
      'Your chat conversations are never exposed to staff, administrators, or peers.',
      'Even if you ever choose to request human counselling support, you review, edit, and explicitly approve a concise 3-line Care Passport before anything is shared.',
    ],
  },
  how: {
    title: 'How It Works',
    subtitle: 'Three gentle layers built around student autonomy.',
    body: [
      '1. Breathe & Check In: Spend a moment with your virtual meadow friends or chat privately at your own pace.',
      '2. Your Consent, Your Passport: Optionally review and edit a brief 3-line Care Card only if you decide you want to talk to a counsellor.',
      '3. The Waiting-Room Bridge: Access calming 2-minute grounding exercises and supportive resources whenever you need a pause.',
    ],
  },
  resources: {
    title: 'Support Resources',
    subtitle: 'Gentle tools and human support whenever you are ready.',
    body: [
      'Inside PulseBridge you will find breathing timers, study-break resets, sleep wind-downs, and direct pathways to campus counsellors or your own Support Circle.',
      'Zero clinical jargon, zero pressure—just calm tools waiting whenever you want them.',
    ],
  },
  contact: {
    title: 'Contact & Campus Care',
    subtitle: 'Questions or feedback about the PulseBridge sanctuary.',
    body: [
      'Reach out to our student wellbeing design team at care@pulsebridge.edu or explore the full interactive workspace from the top navigation.',
    ],
  },
};

interface LandingPageProps {
  onStartPrivateChat: (initialMessage?: string) => void;
  onOpenRolePortal: () => void;
  onSelectRole: (role: DemoRoleId) => void;
  onOpenStudentPage: (tab: StudentTab) => void;
}

export function LandingPage({
  onStartPrivateChat,
  onOpenRolePortal,
  onSelectRole,
  onOpenStudentPage,
}: LandingPageProps) {
  const heroRef = useRef<HTMLElement>(null);
  const heroStageRef = useRef<HTMLDivElement>(null);
  const yourWordRef = useRef<HTMLSpanElement>(null);
  const deservesWordRef = useRef<HTMLSpanElement>(null);
  const placeWordRef = useRef<HTMLSpanElement>(null);
  const safeWordRef = useRef<HTMLSpanElement>(null);
  const meadowBtnRef = useRef<HTMLButtonElement>(null);
  const pagesMenuRef = useRef<HTMLDivElement>(null);

  const [meadowMode, setMeadowMode] = useState<MeadowMode>('watch');
  const [activeAnimal, setActiveAnimal] = useState<AnimalId | null>(null);
  const [burst, setBurst] = useState<{ animal: AnimalId; key: number } | null>(null);
  const [treatCount, setTreatCount] = useState(0);
  const [phoneInput, setPhoneInput] = useState('');
  const [pagesOpen, setPagesOpen] = useState(false);
  const [footerTopic, setFooterTopic] = useState<FooterModalTopic>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pagesMenuRef.current && !pagesMenuRef.current.contains(event.target as Node)) {
        setPagesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useLayoutEffect(() => {
    const stage = heroStageRef.current;
    if (!stage) return;

    const measure = () => {
      const stageRect = stage.getBoundingClientRect();
      const yourRect = yourWordRef.current?.getBoundingClientRect();
      const deservesRect = deservesWordRef.current?.getBoundingClientRect();
      const placeRect = placeWordRef.current?.getBoundingClientRect();
      const safeRect = safeWordRef.current?.getBoundingClientRect();
      const btnRect = meadowBtnRef.current?.getBoundingClientRect();
      if (!yourRect || !deservesRect || !placeRect || !safeRect || !btnRect) return;

      const relX = (r: DOMRect, frac: number) => Math.round(r.left - stageRect.left + r.width * frac);
      const relY = (r: DOMRect, frac: number, offset = 0) =>
        Math.round(r.top - stageRect.top + r.height * frac + offset);

      const yourX = relX(yourRect, 0.5);
      const yourY = relY(yourRect, 0.21);
      const deservesX = relX(deservesRect, 0.56);
      const deservesY = relY(deservesRect, 0.30);

      const placeX = relX(placeRect, 0.62);
      const placeY = relY(placeRect, 0.30);
      const safeX = relX(safeRect, 0.30);
      const safeY = relY(safeRect, 0.30);

      const btnX = relX(btnRect, 0.54);
      const btnY = Math.round(btnRect.top - stageRect.top + 2);

      const topWordY = Math.min(yourY, deservesY);

      const vars: Record<string, string> = {
        '--milo-x-deserves': `${deservesX}px`,
        '--milo-x-your': `${yourX}px`,
        '--milo-y-up-peak': `${topWordY - 34}px`,
        '--milo-y-deserves': `${deservesY}px`,
        '--milo-y-word-hop': `${topWordY - 26}px`,
        '--milo-y-your': `${yourY}px`,

        '--daisy-x-place': `${placeX}px`,
        '--daisy-x-safe': `${safeX}px`,
        '--daisy-x-btn': `${btnX}px`,
        '--daisy-y-up-peak': `${placeY - 46}px`,
        '--daisy-y-place': `${placeY}px`,
        '--daisy-y-word-peak': `${Math.min(placeY, safeY) - 44}px`,
        '--daisy-y-safe': `${safeY}px`,
        '--daisy-y-btn-peak': `${safeY - 24}px`,
        '--daisy-y-btn': `${btnY}px`,
      };

      Object.entries(vars).forEach(([k, v]) => stage.style.setProperty(k, v));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const handleAnimalClick = (animal: AnimalId) => {
    setActiveAnimal(animal);
    setBurst({ animal, key: Date.now() });
    playCalmChime(animal);
    if (meadowMode === 'treat') {
      setTreatCount((c) => c + 1);
    }
  };

  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(null), 1100);
    return () => window.clearTimeout(timer);
  }, [burst]);

  const handleModeChange = (mode: MeadowMode) => {
    setMeadowMode(mode);
    if (mode === 'treat') {
      setTreatCount((c) => c + 1);
      if (!activeAnimal) setActiveAnimal('milo');
    } else if (mode === 'pet' && !activeAnimal) {
      setActiveAnimal('milo');
    }
  };

  const enterMeadow = () => {
    setMeadowMode('pet');
    setActiveAnimal('milo');
    heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePhoneSend = (e: React.FormEvent) => {
    e.preventDefault();
    onStartPrivateChat(phoneInput.trim() || undefined);
  };

  const activeReply = activeAnimal
    ? meadowMode === 'pet'
      ? ANIMAL_REACTIONS[activeAnimal].petReply
      : meadowMode === 'treat'
        ? ANIMAL_REACTIONS[activeAnimal].treatReply
        : ANIMAL_REACTIONS[activeAnimal].watchReply
    : null;

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#303344] font-sans-clean selection:bg-[#EBE6F8] selection:text-[#303344]">
      {/* Airy Pure White Hero Canvas with Delicate Lavender & Warm Yellow Radial Glows */}
      <div
        className="relative overflow-hidden"
        style={{
          backgroundImage: [
            'radial-gradient(circle at 12% 18%, rgba(235, 230, 248, 0.72) 0%, rgba(235, 230, 248, 0) 42%)',
            'radial-gradient(circle at 88% 24%, rgba(255, 249, 230, 0.95) 0%, rgba(255, 249, 230, 0) 44%)',
            'radial-gradient(circle at 14% 85%, rgba(255, 249, 230, 0.7) 0%, rgba(255, 249, 230, 0) 38%)',
            'radial-gradient(circle at 86% 86%, rgba(235, 230, 248, 0.45) 0%, rgba(235, 230, 248, 0) 40%)',
          ].join(', '),
          backgroundColor: '#FFFFFF',
        }}
      >
        {/* Slim Floating White Pill Navigation Bar */}
        <header className="relative z-40 pt-4 sm:pt-5 px-4 sm:px-8">
          <div className="max-w-[1120px] mx-auto rounded-full bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EAE7F2] shadow-[0_10px_30px_-14px_rgba(48,51,68,0.12)] px-4 sm:px-6 h-[60px] flex items-center justify-between gap-3">
            {/* Left: Delicate Purple Double-Arch Bridge Icon + Serif PulseBridge */}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-left focus:outline-none shrink-0"
            >
              <PulseBridgeLogo size="md" />
            </button>

            {/* Center Core Links */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-6 text-[13.5px] font-medium text-[#5C6073]"
            >
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="hover:text-[#303344] transition-colors whitespace-nowrap"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => onOpenStudentPage('care-card')}
                className="hover:text-[#303344] transition-colors whitespace-nowrap"
              >
                Care Passport
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('about-us')}
                className="hover:text-[#303344] transition-colors whitespace-nowrap"
              >
                About Us
              </button>
            </nav>

            {/* Right: Role Portals Menu */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div ref={pagesMenuRef} className="relative hidden lg:block">
                <button
                  type="button"
                  onClick={() => setPagesOpen((v) => !v)}
                  aria-expanded={pagesOpen}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EBE6F8]/65 hover:bg-[#EBE6F8] border border-[#DFD9EE] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#655296] hover:text-[#303344] transition-colors whitespace-nowrap"
                >
                  Role Portals
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${pagesOpen ? 'rotate-180' : ''}`} />
                </button>

                {pagesOpen && (
                  <div className="absolute right-0 mt-3 w-[340px] rounded-[22px] bg-[#FFFFFF] border border-[#EAE7F2] shadow-[0_22px_50px_-14px_rgba(48,51,68,0.16)] p-3 z-50">
                    <div className="px-2 pb-2 flex items-center justify-between border-b border-[#F3F1F8]">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6073]">
                        Switch Role Workspace
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPagesOpen(false);
                          onOpenRolePortal();
                        }}
                        className="text-[11.5px] font-semibold text-[#7663A8] hover:underline"
                      >
                        View All &rarr;
                      </button>
                    </div>
                    <div className="mt-2 space-y-1">
                      {ROLE_PORTAL_OPTIONS.map((role) => {
                        const Icon = role.icon;
                        return (
                          <button
                            key={role.id}
                            type="button"
                            onClick={() => {
                              setPagesOpen(false);
                              onSelectRole(role.id);
                            }}
                            className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-[#EBE6F8]/55 transition-colors"
                          >
                            <span
                              className={`mt-0.5 w-7 h-7 rounded-lg ${role.badgeBg} ${role.badgeText} flex items-center justify-center shrink-0`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[12.5px] font-semibold text-[#303344] leading-tight">
                                {role.label}
                              </span>
                              <span className="block text-[11px] text-[#5C6073] truncate">{role.desc}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile compact quick-role strip */}
          <div className="lg:hidden mt-3 max-w-[1120px] mx-auto overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5 w-max mx-auto">
              {ROLE_PORTAL_OPTIONS.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => onSelectRole(role.id)}
                  className="px-3 py-1 rounded-full bg-[#EBE6F8]/80 border border-[#DFD9EE] text-[11.5px] font-semibold text-[#655296] hover:text-[#303344] whitespace-nowrap"
                >
                  {role.label}
                </button>
              ))}
              <button
                type="button"
                onClick={onOpenRolePortal}
                className="px-3 py-1 rounded-full bg-[#FFFFFF]/90 border border-[#EAE7F2] text-[11.5px] font-medium text-[#5C6073] hover:text-[#303344] whitespace-nowrap"
              >
                View All Roles
              </button>
            </div>
          </div>
        </header>

        {/* Minimalist Editorial Hero + Virtual Sanctuary Meadow Frame with Cross-Layer Animated Pets */}
        <section
          ref={heroRef}
          className="relative max-w-[1040px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-14 sm:pb-16 text-center"
        >
          {/* Delicate drifting pastel petals in open white margins */}
          {[
            { left: '10%', top: '18%', color: '#EBDDF9', delay: '0s' },
            { left: '86%', top: '16%', color: '#FFF0B8', delay: '1.8s' },
            { left: '14%', top: '54%', color: '#F7D7E6', delay: '3.2s' },
            { left: '84%', top: '50%', color: '#E1EFE2', delay: '0.9s' },
          ].map((petal, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className="animate-pb-petal hidden sm:block absolute w-2.5 h-1.5 rounded-full pointer-events-none opacity-70"
              style={{ left: petal.left, top: petal.top, backgroundColor: petal.color, animationDelay: petal.delay }}
            />
          ))}

          {/* Floating Butterfly 1 — Soft Pastel Lavender upper-left margin */}
          <svg
            width="42"
            height="36"
            viewBox="0 0 48 42"
            aria-hidden="true"
            className="animate-pb-flutter hidden sm:block absolute left-[7%] top-[12%] pointer-events-none drop-shadow-2xs"
          >
            <g className="animate-pb-wing">
              <path
                d="M23 19 C16 6, 4 7, 6 17 C8 23, 17 23, 23 20 Z"
                fill="#DDD0F7"
                stroke="#9E8BCE"
                strokeWidth="1"
              />
              <path
                d="M25 19 C32 6, 44 7, 42 17 C40 23, 31 23, 25 20 Z"
                fill="#EBE3FB"
                stroke="#9E8BCE"
                strokeWidth="1"
              />
              <path
                d="M23 21 C16 23, 10 30, 15 33 C19 35, 22 28, 23 22 Z"
                fill="#E8DCFA"
                stroke="#AE9CD8"
                strokeWidth="0.9"
              />
              <path
                d="M25 21 C32 23, 38 30, 33 33 C29 35, 26 28, 25 22 Z"
                fill="#F4EEFD"
                stroke="#AE9CD8"
                strokeWidth="0.9"
              />
              <circle cx="13" cy="15" r="2.2" fill="#FFFFFF" opacity="0.7" />
              <circle cx="35" cy="15" r="2.2" fill="#FFFFFF" opacity="0.7" />
            </g>
            <path d="M23 14 Q19 7 15 6 M25 14 Q29 7 33 6" stroke="#7A6B9D" strokeWidth="1.2" strokeLinecap="round" fill="none" />
            <rect x="22.8" y="13" width="2.4" height="17" rx="1.2" fill="#6D618C" />
          </svg>

          {/* Floating Butterfly 2 — Warm Amber upper-right margin drifting toward meadow */}
          <svg
            width="38"
            height="34"
            viewBox="0 0 48 42"
            aria-hidden="true"
            className="animate-pb-flutter hidden sm:block absolute right-[9%] top-[14%] pointer-events-none drop-shadow-2xs"
            style={{ animationDelay: '2.4s' }}
          >
            <g className="animate-pb-wing">
              <path
                d="M23 19 C16 6, 4 7, 6 17 C8 23, 17 23, 23 20 Z"
                fill="#FBE196"
                stroke="#D1A148"
                strokeWidth="1"
              />
              <path
                d="M25 19 C32 6, 44 7, 42 17 C40 23, 31 23, 25 20 Z"
                fill="#FFF3C6"
                stroke="#D1A148"
                strokeWidth="1"
              />
              <path
                d="M23 21 C16 23, 10 30, 15 33 C19 35, 22 28, 23 22 Z"
                fill="#FCEBB8"
                stroke="#DBB260"
                strokeWidth="0.9"
              />
              <path
                d="M25 21 C32 23, 38 30, 33 33 C29 35, 26 28, 25 22 Z"
                fill="#FFF7D9"
                stroke="#DBB260"
                strokeWidth="0.9"
              />
              <circle cx="13" cy="15" r="2.2" fill="#FFFFFF" opacity="0.75" />
              <circle cx="35" cy="15" r="2.2" fill="#FFFFFF" opacity="0.75" />
            </g>
            <path d="M23 14 Q19 7 15 6 M25 14 Q29 7 33 6" stroke="#92743B" strokeWidth="1.2" strokeLinecap="round" fill="none" />
            <rect x="22.8" y="13" width="2.4" height="17" rx="1.2" fill="#7C6233" />
          </svg>

          {/* Unified Hero Stage: Bold Typography + Buttons + Virtual Sanctuary Meadow Frame */}
          <div ref={heroStageRef} className="relative max-w-[920px] mx-auto pt-12 sm:pt-14">
            {/* Cross-Layer Pet 1: Milo (Meadow Rim <-> "deserves" <-> "Your") */}
            <div className="pointer-events-none absolute left-0 top-0 z-30">
              <div className="animate-pb-milo pointer-events-none">
                <div className="animate-pb-milo-arc pointer-events-none">
                  <div style={{ transform: 'translate(-50%, calc(-100% + 9px))' }} className="pointer-events-none">
                    <button
                      type="button"
                      onClick={() => handleAnimalClick('milo')}
                      aria-label="Milo the golden retriever puppy leaping between the meadow and Your mind deserves"
                      title="Pet Milo"
                      className="pointer-events-auto relative cursor-pointer focus:outline-none group"
                    >
                      {burst?.animal === 'milo' && (
                        <span
                          key={burst.key}
                          aria-hidden="true"
                          className="animate-pb-burst pointer-events-none absolute -top-4 left-1/2 flex items-center gap-1 text-[13px]"
                        >
                          <span className="text-[#927DC2]">&#10084;</span>
                          <span className="text-[#E0AD3E]">&#10022;</span>
                        </span>
                      )}
                      <div className="animate-pb-flip-milo">
                        <svg width="92" height="64" viewBox="0 0 112 78" className="overflow-visible drop-shadow-xs transition-transform group-hover:scale-105">
                          <defs>
                            <linearGradient id="miloCoat" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#FFE7BD" />
                              <stop offset="60%" stopColor="#F2C382" />
                              <stop offset="100%" stopColor="#DF9E56" />
                            </linearGradient>
                            <filter id="miloShadowBlur" x="-30%" y="-30%" width="160%" height="160%">
                              <feGaussianBlur stdDeviation="1.6" />
                            </filter>
                          </defs>
                          {/* Soft paw contact shadow */}
                          <ellipse cx="56" cy="69" rx="23" ry="3.8" fill="#303344" opacity="0.13" filter="url(#miloShadowBlur)" />
                          {/* Wagging golden tail */}
                          <path
                            d="M28 45 C14 39, 10 26, 17 20 C20 18, 23 23, 21 28 C19 33, 24 38, 31 41 Z"
                            fill="#DFA05B"
                            stroke="#B87A3C"
                            strokeWidth="1.2"
                            className="animate-pb-wag"
                          />
                          {/* Far hind leg */}
                          <g className="animate-pb-stride-b">
                            <path
                              d="M36 47 C31 53, 26 60, 29 66 C31 68, 37 68, 38 64 C39 59, 41 53, 43 49 Z"
                              fill="#D6944F"
                              stroke="#B27337"
                              strokeWidth="1.1"
                            />
                          </g>
                          {/* Far front leg */}
                          <g className="animate-pb-stride-a">
                            <path
                              d="M66 47 C71 53, 76 60, 74 66 C72 68, 66 68, 65 64 C64 59, 62 53, 60 49 Z"
                              fill="#E3A764"
                              stroke="#B27337"
                              strokeWidth="1.1"
                            />
                          </g>
                          {/* Sculpted puppy torso & neck */}
                          <path
                            d="M27 44 C26 34, 38 30, 54 32 C64 33, 72 30, 76 35 C78 44, 73 53, 61 54 C46 55, 30 53, 27 44 Z"
                            fill="url(#miloCoat)"
                            stroke="#B27337"
                            strokeWidth="1.3"
                          />
                          {/* Cream chest & tummy highlight */}
                          <path
                            d="M54 48 C62 50, 71 48, 74 41 C72 49, 64 53, 53 53 C45 53, 41 50, 44 47 Z"
                            fill="#FFF3DC"
                          />
                          {/* Near hind leg */}
                          <g className="animate-pb-stride-a">
                            <path
                              d="M34 45 C29 52, 31 61, 35 66 C37 68, 43 68, 42 63 C41 58, 43 51, 45 46 Z"
                              fill="url(#miloCoat)"
                              stroke="#B27337"
                              strokeWidth="1.2"
                            />
                            <ellipse cx="39" cy="66" rx="4.5" ry="2.5" fill="#FFF2DA" stroke="#B27337" strokeWidth="1" />
                          </g>
                          {/* Near front leg */}
                          <g className="animate-pb-stride-b">
                            <path
                              d="M63 44 C64 52, 68 60, 73 65 C76 67, 81 65, 79 61 C76 56, 72 50, 70 43 Z"
                              fill="url(#miloCoat)"
                              stroke="#B27337"
                              strokeWidth="1.2"
                            />
                            <ellipse cx="77" cy="64" rx="4.5" ry="2.5" fill="#FFF2DA" stroke="#B27337" strokeWidth="1" />
                          </g>
                          {/* Sculpted puppy head & snout */}
                          <path
                            d="M62 24 C63 14, 79 11, 88 18 C92 21, 96 24, 98 28 C99 33, 93 38, 86 38 C76 39, 63 35, 62 24 Z"
                            fill="url(#miloCoat)"
                            stroke="#B27337"
                            strokeWidth="1.3"
                          />
                          {/* Soft cream snout & cheek */}
                          <path
                            d="M78 27 C86 25, 95 27, 97 31 C96 36, 88 38, 80 36 C76 35, 75 29, 78 27 Z"
                            fill="#FFF4E0"
                          />
                          {/* Happy floppy ear */}
                          <path
                            d="M66 20 C60 22, 57 32, 62 36 C66 39, 72 34, 72 26 C72 22, 69 19, 66 20 Z"
                            fill="#CA8847"
                            stroke="#9F652D"
                            strokeWidth="1.2"
                            className="animate-pb-ear"
                          />
                          {/* Bright expressive eye */}
                          <circle cx="80" cy="23.5" r="2.6" fill="#2A2833" />
                          <circle cx="80.9" cy="22.6" r="0.9" fill="#FFFFFF" />
                          {/* Wet puppy nose & happy tongue */}
                          <ellipse cx="95.5" cy="28.5" rx="3" ry="2.2" fill="#2A2833" />
                          <path d="M87 33.5 Q91 36.5 94 33" stroke="#8C5236" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                          <path d="M89 34.8 C89 38.5, 93 38.5, 93 34.5 Z" fill="#F29DB3" />
                        </svg>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Cross-Layer Pet 2: Daisy (Meadow Grass <-> "place" <-> "safe." <-> Explore Peaceful Meadow) */}
            <div className="pointer-events-none absolute left-0 top-0 z-30">
              <div className="animate-pb-daisy pointer-events-none">
                <div className="animate-pb-daisy-arc pointer-events-none">
                  <div style={{ transform: 'translate(-50%, calc(-100% + 8px))' }} className="pointer-events-none">
                    <button
                      type="button"
                      onClick={() => handleAnimalClick('daisy')}
                      aria-label="Daisy the meadow bunny hopping across place, safe., and Explore Peaceful Meadow"
                      title="Breathe with Daisy"
                      className="pointer-events-auto relative cursor-pointer focus:outline-none group"
                    >
                      {burst?.animal === 'daisy' && (
                        <span
                          key={burst.key}
                          aria-hidden="true"
                          className="animate-pb-burst pointer-events-none absolute -top-4 left-1/2 flex items-center gap-1 text-[13px]"
                        >
                          <span className="text-[#927DC2]">&#10084;</span>
                          <span className="text-[#E0AD3E]">&#10022;</span>
                        </span>
                      )}
                      <div className="animate-pb-flip-daisy">
                        <svg width="76" height="60" viewBox="0 0 92 74" className="overflow-visible drop-shadow-xs transition-transform group-hover:scale-105">
                          <defs>
                            <linearGradient id="daisyCoat" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#FFFFFF" />
                              <stop offset="100%" stopColor="#EAE0D5" />
                            </linearGradient>
                            <filter id="daisyShadowBlur" x="-30%" y="-30%" width="160%" height="160%">
                              <feGaussianBlur stdDeviation="1.5" />
                            </filter>
                          </defs>
                          {/* Soft paw contact shadow */}
                          <ellipse cx="46" cy="65" rx="19" ry="3.6" fill="#303344" opacity="0.13" filter="url(#daisyShadowBlur)" />
                          {/* Fluffy cotton puff tail */}
                          <circle cx="20" cy="48" r="6.8" fill="#FFFFFF" stroke="#AC9C8E" strokeWidth="1.2" />
                          {/* Back velvet ear */}
                          <g className="animate-pb-ear">
                            <path
                              d="M49 24 C45 12, 47 4, 52 4 C57 4, 58 14, 54 25 Z"
                              fill="#F5EEE7"
                              stroke="#AC9C8E"
                              strokeWidth="1.2"
                            />
                            <path d="M51 22 C49 14, 50 8, 52 8 C54 8, 54 15, 53 22 Z" fill="#F4C7D7" />
                          </g>
                          {/* Far front paw */}
                          <g className="animate-pb-stride-b">
                            <path
                              d="M57 49 C61 54, 65 59, 62 63 C60 65, 55 64, 54 60 Z"
                              fill="#EDE4DB"
                              stroke="#AC9C8E"
                              strokeWidth="1.1"
                            />
                          </g>
                          {/* Sculpted arched bunny body */}
                          <path
                            d="M23 48 C22 36, 36 30, 50 35 C58 38, 63 46, 59 54 C54 60, 27 59, 23 48 Z"
                            fill="url(#daisyCoat)"
                            stroke="#AC9C8E"
                            strokeWidth="1.3"
                          />
                          {/* Articulated springing hind leg */}
                          <g className="animate-pb-stride-a">
                            <path
                              d="M27 48 C24 55, 29 63, 42 63 C46 63, 47 59, 43 58 C37 57, 36 51, 35 46 Z"
                              fill="#FAF6F1"
                              stroke="#AC9C8E"
                              strokeWidth="1.2"
                            />
                          </g>
                          {/* Near front paw */}
                          <g className="animate-pb-stride-a">
                            <path
                              d="M52 47 C56 54, 62 59, 67 61 C69 62, 68 66, 63 65 C57 64, 50 56, 48 49 Z"
                              fill="url(#daisyCoat)"
                              stroke="#AC9C8E"
                              strokeWidth="1.2"
                            />
                          </g>
                          {/* Sweet rounded bunny head */}
                          <path
                            d="M48 29 C50 20, 65 18, 72 25 C76 29, 76 37, 68 40 C59 43, 47 38, 48 29 Z"
                            fill="url(#daisyCoat)"
                            stroke="#AC9C8E"
                            strokeWidth="1.3"
                          />
                          {/* Front velvet ear */}
                          <g className="animate-pb-ear" style={{ animationDelay: '0.15s' }}>
                            <path
                              d="M52 24 C43 13, 41 4, 46 3 C51 2, 56 12, 56 23 Z"
                              fill="url(#daisyCoat)"
                              stroke="#AC9C8E"
                              strokeWidth="1.2"
                            />
                            <path d="M51 21 C46 13, 45 7, 47.5 6.5 C50 6, 53 14, 53.5 21 Z" fill="#F4C7D7" />
                          </g>
                          {/* Bright dark eye, blush cheek, tiny pink nose */}
                          <ellipse cx="63" cy="34.5" rx="3.4" ry="2.2" fill="#F7D3E0" opacity="0.75" />
                          <circle cx="63.5" cy="29" r="2.2" fill="#2A2833" />
                          <circle cx="64.2" cy="28.3" r="0.8" fill="#FFFFFF" />
                          <ellipse cx="74" cy="31.5" rx="2" ry="1.5" fill="#E397AE" />
                          <path d="M68 35.5 Q71 37 73 34.8" stroke="#9B897C" strokeWidth="1.1" strokeLinecap="round" fill="none" />
                        </svg>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Headline Lockup with Organic Curved Cubic-Bézier Botanical Tufts */}
            <div className="relative inline-block max-w-[840px] mx-auto">
              {/* Left Edge Organic Curved Meadow Grasses & Wildflowers */}
              <svg
                width="164"
                height="152"
                viewBox="0 0 164 152"
                aria-hidden="true"
                className="hidden md:block absolute -left-32 lg:-left-36 -bottom-3 pointer-events-none"
              >
                <ellipse cx="82" cy="140" rx="48" ry="8" fill="#E4EFE5" opacity="0.82" />
                {/* Tapered cubic-Bézier curved grass blades */}
                <path d="M71 140 C63 108, 49 74, 29 45 C46 76, 59 109, 65 140 Z" fill="#9BB79E" />
                <path d="M81 140 C77 98, 70 58, 63 22 C74 58, 82 98, 86 140 Z" fill="#B6CCB7" />
                <path d="M90 140 C96 104, 105 76, 118 53 C109 80, 100 108, 95 140 Z" fill="#89A68D" />
                <path d="M64 140 C51 118, 35 100, 14 88 C36 103, 50 120, 59 140 Z" fill="#AEC6B0" />
                <path d="M97 140 C108 120, 121 106, 138 96 C123 110, 111 124, 102 140 Z" fill="#C6D7C4" />
                {/* Golden wheat/oat plumes */}
                <ellipse cx="63" cy="22" rx="3.6" ry="8.2" transform="rotate(-12 63 22)" fill="#EDE2C8" />
                <ellipse cx="68" cy="34" rx="3.1" ry="6.8" transform="rotate(14 68 34)" fill="#E2D4B6" />
                <ellipse cx="59" cy="40" rx="2.9" ry="6.2" transform="rotate(-16 59 40)" fill="#EDE2C8" />
                {/* Pastel lavender blossom */}
                <g transform="translate(27, 78)">
                  <circle cx="-4.4" cy="0" r="4.6" fill="#DDD2F5" />
                  <circle cx="4.4" cy="0" r="4.6" fill="#EBE6F8" />
                  <circle cx="0" cy="-4.4" r="4.6" fill="#DDD2F5" />
                  <circle cx="0" cy="4.4" r="4.6" fill="#EBE6F8" />
                  <circle cx="0" cy="0" r="2.5" fill="#F4D77B" />
                </g>
                {/* Warm buttercup */}
                <g transform="translate(117, 52)">
                  <circle cx="-4.6" cy="0" r="4.6" fill="#FFEBA3" />
                  <circle cx="4.6" cy="0" r="4.6" fill="#FFF3C8" />
                  <circle cx="0" cy="-4.6" r="4.6" fill="#FFEBA3" />
                  <circle cx="0" cy="4.6" r="4.6" fill="#FCE28D" />
                  <circle cx="0" cy="0" r="2.4" fill="#DFAA4D" />
                </g>
              </svg>

              {/* Right Edge Organic Curved Meadow Grasses & Wildflowers */}
              <svg
                width="164"
                height="152"
                viewBox="0 0 164 152"
                aria-hidden="true"
                className="hidden md:block absolute -right-32 lg:-right-36 -bottom-3 pointer-events-none"
              >
                <ellipse cx="82" cy="140" rx="48" ry="8" fill="#E4EFE5" opacity="0.82" />
                <path d="M77 140 C81 98, 86 58, 92 22 C82 58, 76 98, 72 140 Z" fill="#B6CCB7" />
                <path d="M87 140 C97 106, 111 74, 128 46 C113 76, 101 108, 93 140 Z" fill="#9BB79E" />
                <path d="M68 140 C62 106, 52 78, 39 56 C49 82, 57 109, 63 140 Z" fill="#89A68D" />
                <path d="M97 140 C111 118, 127 100, 146 89 C128 103, 114 120, 102 140 Z" fill="#AEC6B0" />
                <path d="M62 140 C51 120, 39 107, 23 97 C38 110, 49 124, 57 140 Z" fill="#C6D7C4" />
                {/* Golden wheat/oat plumes */}
                <ellipse cx="92" cy="22" rx="3.6" ry="8.2" transform="rotate(12 92 22)" fill="#EDE2C8" />
                <ellipse cx="87" cy="34" rx="3.1" ry="6.8" transform="rotate(-14 87 34)" fill="#E2D4B6" />
                <ellipse cx="96" cy="40" rx="2.9" ry="6.2" transform="rotate(16 96 40)" fill="#EDE2C8" />
                {/* Pastel lavender blossom */}
                <g transform="translate(40, 55)">
                  <circle cx="-4.4" cy="0" r="4.6" fill="#DDD2F5" />
                  <circle cx="4.4" cy="0" r="4.6" fill="#EBE6F8" />
                  <circle cx="0" cy="-4.4" r="4.6" fill="#DDD2F5" />
                  <circle cx="0" cy="4.4" r="4.6" fill="#EBE6F8" />
                  <circle cx="0" cy="0" r="2.5" fill="#F4D77B" />
                </g>
                {/* Soft blush flower */}
                <g transform="translate(129, 75)">
                  <circle cx="-4.4" cy="0" r="4.4" fill="#F8D8E6" />
                  <circle cx="4.4" cy="0" r="4.4" fill="#FBE8F0" />
                  <circle cx="0" cy="-4.4" r="4.4" fill="#F8D8E6" />
                  <circle cx="0" cy="4.4" r="4.4" fill="#FBE8F0" />
                  <circle cx="0" cy="0" r="2.3" fill="#F4D77B" />
                </g>
              </svg>

              <h1 className="font-editorial text-[32px] sm:text-[52px] lg:text-[62px] leading-[1.04] tracking-[-0.02em] font-semibold text-[#232533] flex flex-col items-center">
                <span className="relative inline-block">
                  <span ref={yourWordRef}>Your</span> mind <span ref={deservesWordRef}>deserves</span>
                </span>
                <span className="relative inline-block mt-10 sm:mt-14">
                  a <span ref={placeWordRef}>place</span> that feels <span ref={safeWordRef}>safe.</span>
                </span>
              </h1>
            </div>

            {/* Supporting Subtitle — Widened for 2 balanced lines without orphan word */}
            <p className="mt-6 max-w-[590px] mx-auto text-[15px] sm:text-[16px] leading-[1.68] text-[#5C6073]">
              Breathe, talk to our private AI companion, or spend a peaceful moment with our virtual meadow pets. 100%
              private, zero judgment, student-led.
            </p>

            {/* Centered Dual Pill CTAs with LUNA & PIP Actively Leaping Across Buttons & Grass */}
            <div className="mt-14 sm:mt-16 flex justify-center">
              <div className="relative inline-flex flex-wrap items-center justify-center gap-3.5">
                {/* Organic curved lavender & sage grass tuft tucked at left edge of Start Private Chat */}
                <svg
                  width="62"
                  height="58"
                  viewBox="0 0 62 58"
                  aria-hidden="true"
                  className="hidden sm:block absolute -left-16 bottom-0 pointer-events-none"
                >
                  <path d="M31 54 C25 38, 19 26, 12 15 C20 27, 26 39, 28 54 Z" fill="#C9BEE6" />
                  <path d="M37 54 C36 36, 36 22, 38 8 C34 22, 33 36, 33 54 Z" fill="#A5C1A8" />
                  <path d="M42 54 C46 41, 50 32, 55 24 C49 33, 44 42, 39 54 Z" fill="#C0D5BE" />
                  <circle cx="12" cy="14" r="3.4" fill="#DDD2F5" />
                  <circle cx="16" cy="17" r="2.7" fill="#EBE6F8" />
                  <circle cx="38" cy="8" r="2.8" fill="#EDE4FB" />
                </svg>

                {/* Luna — Tabby Kitten leaping smoothly across Start Private Chat <-> Explore Peaceful Meadow */}
                <div className="hidden sm:block pointer-events-none">
                  <div className="animate-pb-luna pointer-events-none absolute bottom-[calc(100%-7px)] z-30">
                    <div className="animate-pb-luna-arc pointer-events-none">
                      <button
                        type="button"
                        onClick={() => handleAnimalClick('luna')}
                        aria-label="Luna the tabby kitten leaping between Start Private Chat and Explore Peaceful Meadow"
                        title="Pet Luna"
                        className="pointer-events-auto relative cursor-pointer focus:outline-none group"
                      >
                        {burst?.animal === 'luna' && (
                          <span
                            key={burst.key}
                            aria-hidden="true"
                            className="animate-pb-burst pointer-events-none absolute -top-4 left-1/2 flex items-center gap-1 text-[13px]"
                          >
                            <span className="text-[#927DC2]">&#10084;</span>
                            <span className="text-[#E0AD3E]">&#10022;</span>
                          </span>
                        )}
                        <div className="animate-pb-flip-luna">
                          <svg width="86" height="58" viewBox="0 0 100 68" className="overflow-visible drop-shadow-xs transition-transform group-hover:scale-105">
                            <defs>
                              <linearGradient id="lunaCoat" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#F5D3AE" />
                                <stop offset="100%" stopColor="#D49B68" />
                              </linearGradient>
                              <filter id="lunaShadowBlur" x="-30%" y="-30%" width="160%" height="160%">
                                <feGaussianBlur stdDeviation="1.4" />
                              </filter>
                            </defs>
                            <ellipse cx="52" cy="60.5" rx="22" ry="3.4" fill="#303344" opacity="0.13" filter="url(#lunaShadowBlur)" />
                            {/* Playful S-curved tabby tail */}
                            <path
                              d="M27 41 C14 37, 10 22, 19 17 C23 15, 25 20, 21 24 C18 28, 22 33, 29 36 Z"
                              fill="#CE915C"
                              stroke="#98633C"
                              strokeWidth="1.2"
                              className="animate-pb-wag"
                            />
                            {/* Far hind & front paws */}
                            <g className="animate-pb-stride-b">
                              <path d="M35 45 L30 59 C30 61, 35 62, 36 59 L40 46 Z" fill="#C98D59" stroke="#98633C" strokeWidth="1.1" />
                            </g>
                            <g className="animate-pb-stride-a">
                              <path d="M62 45 L67 59 C67 61, 62 62, 61 59 L57 46 Z" fill="#D59A67" stroke="#98633C" strokeWidth="1.1" />
                            </g>
                            {/* Sleek feline torso */}
                            <path
                              d="M26 39 C27 31, 40 28, 56 30 C64 31, 69 34, 69 42 C68 49, 58 50, 44 50 C32 50, 25 46, 26 39 Z"
                              fill="url(#lunaCoat)"
                              stroke="#98633C"
                              strokeWidth="1.2"
                            />
                            {/* Tabby stripes */}
                            <path d="M37 31 Q41 37 37 42 M46 30 Q50 37 46 42 M55 31 Q59 37 55 42" stroke="#9D6740" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                            {/* Near hind & front paws with white mittens */}
                            <g className="animate-pb-stride-a">
                              <path d="M33 44 L34 60 C34 62, 39 62, 40 59 L40 45 Z" fill="url(#lunaCoat)" stroke="#98633C" strokeWidth="1.1" />
                              <ellipse cx="37" cy="60" rx="3.8" ry="2.2" fill="#FFF2E2" />
                            </g>
                            <g className="animate-pb-stride-b">
                              <path d="M58 43 L62 59 C63 61, 68 60, 67 57 L64 43 Z" fill="url(#lunaCoat)" stroke="#98633C" strokeWidth="1.1" />
                              <ellipse cx="65" cy="59" rx="3.8" ry="2.2" fill="#FFF2E2" />
                            </g>
                            {/* Kitten head & ears */}
                            <path
                              d="M60 27 C61 17, 77 16, 84 25 C87 30, 84 39, 73 40 C64 40, 59 35, 60 27 Z"
                              fill="url(#lunaCoat)"
                              stroke="#98633C"
                              strokeWidth="1.2"
                            />
                            <polygon points="62,21 63,10 70,17" fill="#E8BF98" stroke="#98633C" strokeWidth="1.1" strokeLinejoin="round" />
                            <polygon points="73,17 80,10 81,21" fill="#E8BF98" stroke="#98633C" strokeWidth="1.1" strokeLinejoin="round" />
                            <polygon points="63.8,19.5 64.5,13.5 68.5,17" fill="#F4C7D5" />
                            <polygon points="74.5,17 79,13.5 79.6,19.5" fill="#F4C7D5" />
                            {/* Cheerful kitten face */}
                            <ellipse cx="75" cy="33" rx="6.5" ry="4.5" fill="#FFF3E4" />
                            <circle cx="71" cy="27" r="2.1" fill="#2A2833" />
                            <circle cx="71.6" cy="26.3" r="0.7" fill="#FFFFFF" />
                            <circle cx="79.5" cy="27" r="2.1" fill="#2A2833" />
                            <circle cx="80.1" cy="26.3" r="0.7" fill="#FFFFFF" />
                            <ellipse cx="75.5" cy="30.8" rx="1.7" ry="1.2" fill="#DA899E" />
                            <path d="M63 32 L57 30 M63 34.5 L57 35 M83 32 L89 30.5 M83 34.5 L89 35" stroke="#8C6040" strokeWidth="1" strokeLinecap="round" />
                          </svg>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartPrivateChat()}
                  className="relative z-10 px-7 py-3 rounded-full bg-[#927DC2] hover:bg-[#7663A8] text-[14.5px] font-medium text-white shadow-[0_12px_26px_-6px_rgba(118,99,168,0.45)] transition-all"
                >
                  Start Private Chat
                </button>

                <button
                  ref={meadowBtnRef}
                  type="button"
                  onClick={enterMeadow}
                  className="relative z-10 px-7 py-3 rounded-full bg-[#FCE9A6] hover:bg-[#FADFA0] border border-[#E6C76D] text-[14.5px] font-medium text-[#303344] shadow-[0_10px_22px_-8px_rgba(176,144,54,0.3)] transition-all"
                >
                  Explore Peaceful Meadow
                </button>

                {/* Organic curved pale sage grass behind Pip on the right (does not offset centering) */}
                <svg
                  width="52"
                  height="48"
                  viewBox="0 0 52 48"
                  aria-hidden="true"
                  className="hidden sm:block absolute -right-16 bottom-0 pointer-events-none"
                >
                  <ellipse cx="26" cy="43" rx="17" ry="3.5" fill="#DFEBDF" opacity="0.85" />
                  <path d="M22 43 C22 30, 24 19, 28 9 C26 20, 25 31, 25 43 Z" fill="#9FB9A1" />
                  <path d="M29 43 C32 32, 36 24, 41 16 C35 25, 31 33, 27 43 Z" fill="#B9CEB9" />
                  <path d="M18 43 C15 35, 11 28, 7 22 C12 29, 15 36, 16 43 Z" fill="#C5D7C2" />
                  <circle cx="28" cy="9" r="2.6" fill="#FFF0BA" />
                </svg>

                {/* Pip — Sunny Yellow Duckling hopping onto Explore Peaceful Meadow & back to the sage grass */}
                <div className="hidden sm:block pointer-events-none">
                  <div className="animate-pb-pip pointer-events-none absolute bottom-0.5 z-30">
                    <div className="animate-pb-pip-arc pointer-events-none">
                      <button
                        type="button"
                        onClick={() => handleAnimalClick('pip')}
                        aria-label="Pip the tiny yellow duckling hopping onto Explore Peaceful Meadow"
                        title="Feed Pip"
                        className="pointer-events-auto relative cursor-pointer focus:outline-none group"
                      >
                        {burst?.animal === 'pip' && (
                          <span
                            key={burst.key}
                            aria-hidden="true"
                            className="animate-pb-burst pointer-events-none absolute -top-4 left-1/2 flex items-center gap-1 text-[13px]"
                          >
                            <span className="text-[#927DC2]">&#10084;</span>
                            <span className="text-[#E0AD3E]">&#10022;</span>
                          </span>
                        )}
                        <div className="animate-pb-flip-pip">
                          <svg width="56" height="54" viewBox="0 0 64 60" className="overflow-visible drop-shadow-xs transition-transform group-hover:scale-105">
                            <defs>
                              <linearGradient id="pipCoat" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#FFF2A8" />
                                <stop offset="100%" stopColor="#F5C947" />
                              </linearGradient>
                              <filter id="pipShadowBlur" x="-30%" y="-30%" width="160%" height="160%">
                                <feGaussianBlur stdDeviation="1.2" />
                              </filter>
                            </defs>
                            <ellipse cx="29" cy="54" rx="14" ry="2.8" fill="#303344" opacity="0.13" filter="url(#pipShadowBlur)" />
                            {/* Waddling orange feet */}
                            <g className="animate-pb-stride-a">
                              <path d="M24 44 L23 52 L28 53" stroke="#E08C3E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                            </g>
                            <g className="animate-pb-stride-b">
                              <path d="M33 44 L34 52 L39 53" stroke="#E08C3E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                            </g>
                            {/* Plump sculpted duckling body + upturned tail */}
                            <path
                              d="M14 32 C16 29, 21 31, 25 30 C29 28, 39 27, 43 34 C45 41, 38 47, 27 47 C18 47, 11 40, 14 32 Z"
                              fill="url(#pipCoat)"
                              stroke="#C79F35"
                              strokeWidth="1.2"
                            />
                            {/* Fluttering tiny duckling wing */}
                            <path
                              d="M20 34 C25 31, 33 33, 34 38 C31 41, 22 41, 20 34 Z"
                              fill="#F2C242"
                              stroke="#C79F35"
                              strokeWidth="0.9"
                              className="animate-pb-wing"
                            />
                            {/* Duckling head + warm orange bill */}
                            <circle cx="38" cy="21" r="10.2" fill="url(#pipCoat)" stroke="#C79F35" strokeWidth="1.2" />
                            <path d="M47 20 C53 20.5, 55 23.5, 47 25.2 Z" fill="#EE9A46" stroke="#C4742A" strokeWidth="1" strokeLinejoin="round" />
                            <circle cx="41.2" cy="18.8" r="1.9" fill="#2A2833" />
                            <circle cx="41.8" cy="18.2" r="0.7" fill="#FFFFFF" />
                            <ellipse cx="38.5" cy="22.8" rx="2.2" ry="1.4" fill="#F8B4AE" opacity="0.55" />
                          </svg>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Caption text */}
            <p className="mt-5 text-[12.5px] font-medium tracking-wide text-[#8E7AB8]">
              Your space. Your pace. Your privacy.
            </p>

            {/* Subtle interactive whisper only when a pet is clicked */}
            {activeReply && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#FFFFFF]/95 border border-[#EAE7F2] px-4 py-1.5 text-[12.5px] text-[#5C6073] shadow-xs animate-pb-in">
                <span className="w-2 h-2 rounded-full bg-[#927DC2]" />
                <span>{activeReply}</span>
                {treatCount > 0 && (
                  <span className="ml-1 text-[11px] font-medium text-[#8C6D24] bg-[#FFF9E6] border border-[#EFE1BA] rounded-full px-2 py-0.5">
                    {treatCount} {treatCount === 1 ? 'treat' : 'treats'}
                  </span>
                )}
              </div>
            )}

            {/* Bottom Center Clean Pill Switcher Framed by Organic Curved Grass Blades */}
            <div className="mt-10 sm:mt-12 flex items-center justify-center">
              <div className="relative inline-flex items-center">
                {/* Left curved sage grass framing bottom switcher */}
                <svg
                  width="54"
                  height="46"
                  viewBox="0 0 54 46"
                  aria-hidden="true"
                  className="hidden sm:block -mr-3 mb-0.5 pointer-events-none opacity-85"
                >
                  <path d="M33 42 C28 29, 22 18, 15 9 C23 19, 29 30, 30 42 Z" fill="#B6CBB7" />
                  <path d="M40 42 C39 28, 38 17, 36 8 C36 18, 36 29, 36 42 Z" fill="#C6D6C4" />
                  <path d="M27 42 C21 33, 14 27, 7 23 C14 29, 20 35, 24 42 Z" fill="#CBD8CA" />
                  <ellipse cx="15" cy="9" rx="2.4" ry="5.5" transform="rotate(-20 15 9)" fill="#EAE0CA" />
                </svg>

                <div
                  role="group"
                  aria-label="Meadow interaction mode"
                  className="inline-flex items-center rounded-full bg-[#FFFFFF]/95 border border-[#EAE7F2] shadow-[0_8px_24px_-10px_rgba(48,51,68,0.12)] px-3.5 sm:px-5 py-2 text-[12.5px] sm:text-[13px] font-medium text-[#46495C]"
                >
                  <button
                    type="button"
                    onClick={() => handleModeChange('pet')}
                    className={`px-2 py-0.5 rounded-full transition-colors ${
                      meadowMode === 'pet' ? 'text-[#7663A8] font-semibold bg-[#EBE6F8]/70' : 'hover:text-[#303344]'
                    }`}
                  >
                    Pet a friend
                  </button>
                  <span className="mx-1 sm:mx-1.5 text-[#B6B2C6] select-none">&bull;</span>
                  <button
                    type="button"
                    onClick={() => handleModeChange('treat')}
                    className={`px-2 py-0.5 rounded-full transition-colors ${
                      meadowMode === 'treat' ? 'text-[#7663A8] font-semibold bg-[#FFF9E6]' : 'hover:text-[#303344]'
                    }`}
                  >
                    Give a treat
                  </button>
                  <span className="mx-1 sm:mx-1.5 text-[#B6B2C6] select-none">&bull;</span>
                  <button
                    type="button"
                    onClick={() => handleModeChange('watch')}
                    className={`px-2 py-0.5 rounded-full transition-colors ${
                      meadowMode === 'watch' ? 'text-[#7663A8] font-semibold bg-[#EAF2EB]/70' : 'hover:text-[#303344]'
                    }`}
                  >
                    Just watch
                  </button>
                </div>

                {/* Right curved sage grass framing bottom switcher */}
                <svg
                  width="54"
                  height="46"
                  viewBox="0 0 54 46"
                  aria-hidden="true"
                  className="hidden sm:block -ml-3 mb-0.5 pointer-events-none opacity-85"
                >
                  <path d="M21 42 C26 29, 32 18, 39 9 C31 19, 25 30, 24 42 Z" fill="#B6CBB7" />
                  <path d="M14 42 C15 28, 16 17, 18 8 C18 18, 18 29, 18 42 Z" fill="#C6D6C4" />
                  <path d="M27 42 C33 33, 40 27, 47 23 C40 29, 34 35, 30 42 Z" fill="#CBD8CA" />
                  <ellipse cx="39" cy="9" rx="2.4" ry="5.5" transform="rotate(20 39 9)" fill="#EAE0CA" />
                </svg>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION: Features — A Gentle, Student-First Approach */}
      <main>
        <section id="how-it-works" className="max-w-[1160px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
          <div className="max-w-[600px] mx-auto text-center">
            <h2 className="font-editorial text-[34px] sm:text-[42px] leading-[1.16] font-medium text-[#303344]">
              A gentle, student-first approach
            </h2>
            <p className="mt-4 text-[16px] leading-[1.65] text-[#5C6073]">
              Support that respects your boundaries, your choices, and your journey.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-7">
            {/* Card 1: 100% Private AI Companion */}
            <article className="group rounded-[22px] bg-[#FFFFFF] border border-[#EAE7F2] p-8 shadow-[0_16px_42px_-24px_rgba(48,51,68,0.12)] hover:shadow-[0_22px_50px_-22px_rgba(118,99,168,0.18)] transition-all flex flex-col">
              <div className="w-16 h-16 rounded-2xl bg-[#EBE6F8]/70 flex items-center justify-center mb-6">
                <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
                  <path
                    d="M12 18 C12 12, 18 8, 28 8 L40 8 C50 8, 54 13, 54 22 L54 34 C54 42, 49 47, 40 47 L25 47 L15 55 L17 45 C13 42, 12 38, 12 32 Z"
                    fill="#EBE6F8"
                    stroke="#7663A8"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <polygon points="24,25 26,18 30,23" fill="#E6C3A4" />
                  <polygon points="36,23 40,18 42,25" fill="#E6C3A4" />
                  <circle cx="33" cy="30" r="8.5" fill="#ECD1B8" />
                  <circle cx="30" cy="29" r="1.2" fill="#303344" />
                  <circle cx="36" cy="29" r="1.2" fill="#303344" />
                  <circle cx="33" cy="31.5" r="1" fill="#D98CA3" />
                </svg>
              </div>
              <h3 className="font-editorial text-[23px] font-medium text-[#303344] leading-snug">
                100% Private AI Companion
              </h3>
              <p className="mt-3 text-[15px] leading-[1.68] text-[#5C6073] flex-1">
                Vent, talk, or share anytime. Your conversations stay private unless you choose to share them.
              </p>
              <button
                type="button"
                onClick={() => onStartPrivateChat()}
                className="mt-6 self-start text-[13.5px] font-medium text-[#7663A8] hover:text-[#655296] transition-colors"
              >
                Open companion &rarr;
              </button>
            </article>

            {/* Card 2: Your Consent, Your Passport */}
            <article
              id="care-passport"
              className="group rounded-[22px] bg-[#FFFFFF] border border-[#EAE7F2] p-8 shadow-[0_16px_42px_-24px_rgba(48,51,68,0.12)] hover:shadow-[0_22px_50px_-22px_rgba(118,99,168,0.18)] transition-all flex flex-col"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#FFF9E6] border border-[#F2E9CA] flex items-center justify-center mb-6">
                <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
                  <rect x="10" y="16" width="44" height="32" rx="6" fill="#FFFFFF" stroke="#7663A8" strokeWidth="1.8" />
                  <path d="M11 19 L32 35 L53 19" fill="none" stroke="#9C8CC5" strokeWidth="1.8" strokeLinejoin="round" />
                  <circle cx="32" cy="34" r="7" fill="#C4B6E6" stroke="#7663A8" strokeWidth="1.4" />
                  <path d="M29.5 34 L31.5 36 L35 32" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h3 className="font-editorial text-[23px] font-medium text-[#303344] leading-snug">
                Your Consent, Your Passport
              </h3>
              <p className="mt-3 text-[15px] leading-[1.68] text-[#5C6073] flex-1">
                Your AI companion can prepare a concise 3-line Care Card. Review, edit, and approve it before sharing
                with a counsellor.
              </p>
              <button
                type="button"
                onClick={() => onOpenStudentPage('care-card')}
                className="mt-6 self-start text-[13.5px] font-medium text-[#7663A8] hover:text-[#655296] transition-colors"
              >
                Preview Care Passport &rarr;
              </button>
            </article>

            {/* Card 3: The Waiting-Room Bridge */}
            <article className="group rounded-[22px] bg-[#FFFFFF] border border-[#EAE7F2] p-8 shadow-[0_16px_42px_-24px_rgba(48,51,68,0.12)] hover:shadow-[0_22px_50px_-22px_rgba(118,99,168,0.18)] transition-all flex flex-col">
              <div className="w-16 h-16 rounded-2xl bg-[#EAF2EB] border border-[#DCE8DC] flex items-center justify-center mb-6">
                <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
                  <path d="M18 30 H44 V40 C44 47 38 51 31 51 C24 51 18 47 18 40 Z" fill="#FFFFFF" stroke="#6E8F7B" strokeWidth="1.8" />
                  <path d="M44 33 C50 33 50 43 44 43" fill="none" stroke="#6E8F7B" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M25 22 Q23 17 26 13 M33 22 Q31 16 34 12" fill="none" stroke="#A6BEA9" strokeWidth="1.7" strokeLinecap="round" />
                  <ellipse cx="48" cy="24" rx="5" ry="2.5" transform="rotate(-30 48 24)" fill="#B6CEBA" />
                </svg>
              </div>
              <h3 className="font-editorial text-[23px] font-medium text-[#303344] leading-snug">
                The Waiting-Room Bridge
              </h3>
              <p className="mt-3 text-[15px] leading-[1.68] text-[#5C6073] flex-1">
                While waiting for support, explore 2-minute grounding exercises, calming activities, and optional
                anonymous peer support.
              </p>
              <button
                type="button"
                onClick={() => onOpenStudentPage('toolkit')}
                className="mt-6 self-start text-[13.5px] font-medium text-[#7663A8] hover:text-[#655296] transition-colors"
              >
                Explore calm toolkit &rarr;
              </button>
            </article>
          </div>
        </section>

        {/* SECTION: Lower Call-to-Action Banner with Realistic Smartphone Mockup */}
        <section className="max-w-[1160px] mx-auto px-6 lg:px-10 pb-20 lg:pb-24">
          <div
            className="rounded-[28px] border border-[#EAE7F2] px-7 sm:px-12 lg:px-16 py-12 lg:py-16 shadow-[0_24px_60px_-28px_rgba(48,51,68,0.14)] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center"
            style={{
              background: 'linear-gradient(125deg, #F3EFFB 0%, #FAF8F4 52%, #FFF9E6 100%)',
            }}
          >
            {/* Left Side */}
            <div className="lg:col-span-7 text-center lg:text-left">
              <h2 className="font-editorial text-[34px] sm:text-[42px] leading-[1.15] font-medium text-[#303344]">
                Need to talk? We’re here for you.
              </h2>
              <p className="mt-4 max-w-[490px] mx-auto lg:mx-0 text-[16px] leading-[1.68] text-[#5C6073]">
                Take a breath. Start wherever you are. You don't have to figure everything out at once.
              </p>
              <div className="mt-8 flex flex-wrap justify-center lg:justify-start gap-3.5">
                <button
                  type="button"
                  onClick={() => onStartPrivateChat()}
                  className="px-7 py-3.5 rounded-full bg-[#7663A8] hover:bg-[#655296] text-[15px] font-medium text-white shadow-[0_10px_24px_-6px_rgba(118,99,168,0.45)] transition-all"
                >
                  Open Private Chat
                </button>
                <button
                  type="button"
                  onClick={() => onOpenStudentPage('dashboard')}
                  className="px-6 py-3.5 rounded-full bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] border border-[#E2DCEF] text-[14.5px] font-medium text-[#303344] transition-all"
                >
                  Go to Student Space
                </button>
              </div>
            </div>

            {/* Right Side: Smartphone Mockup */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-[292px] rounded-[38px] bg-[#2D3040] p-[9px] shadow-[0_26px_60px_-14px_rgba(48,51,68,0.28)]">
                <div className="rounded-[30px] bg-[#FFFFFF] overflow-hidden border border-[#EAE7F2]">
                  <div className="pt-2.5 pb-1.5 flex justify-center bg-[#FAF9FC]">
                    <div className="w-16 h-1.5 rounded-full bg-[#E1DCEB]" />
                  </div>

                  <div className="px-4 py-3 border-b border-[#F0EDF6] bg-[#FAF9FC] flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[#FFF4DC] border border-[#EFE1BA] flex items-center justify-center shrink-0">
                        <svg viewBox="0 0 36 36" className="w-7 h-7" aria-hidden="true">
                          <circle cx="18" cy="19" r="10" fill="#E5B77B" />
                          <ellipse cx="10.5" cy="19" rx="3" ry="6" fill="#C98E4D" />
                          <ellipse cx="25.5" cy="19" rx="3" ry="6" fill="#C98E4D" />
                          <ellipse cx="18" cy="22" rx="4.5" ry="3.2" fill="#F4D8AF" />
                          <circle cx="18" cy="20.6" r="1.4" fill="#303344" />
                          <circle cx="14.5" cy="17.2" r="1.3" fill="#303344" />
                          <circle cx="21.5" cy="17.2" r="1.3" fill="#303344" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-[12.5px] font-semibold text-[#303344] leading-tight">Milo · AI Companion</p>
                        <p className="text-[10.5px] text-[#6E8F7B] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#7FA88C] inline-block" />
                          Private &amp; listening
                        </p>
                      </div>
                    </div>
                    <Lock className="w-3.5 h-3.5 text-[#7663A8]" />
                  </div>

                  <div className="p-4 h-[196px] bg-gradient-to-b from-[#FFFFFF] to-[#FAF9FC] flex flex-col justify-between">
                    <div className="self-start max-w-[88%] rounded-2xl rounded-tl-sm bg-[#EBE6F8]/75 border border-[#E2DAF5] px-3.5 py-2.5 text-[12.5px] leading-[1.55] text-[#303344]">
                      Hey there, take your time. I’m listening.
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {['Just feeling tired', 'Exam stress'].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => onStartPrivateChat(chip)}
                          className="rounded-full bg-[#FFF9E6] border border-[#EDE1BA] px-2.5 py-1 text-[10.5px] text-[#5C6073] hover:text-[#303344] transition-colors"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={handlePhoneSend}
                    className="p-3 border-t border-[#F0EDF6] bg-[#FFFFFF] flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="Write a message..."
                      className="flex-1 min-w-0 bg-[#FAF9FC] border border-[#EAE7F2] rounded-full px-3 py-1.5 text-[11.5px] text-[#303344] placeholder:text-[#989CAF] focus:outline-none focus:border-[#7663A8]"
                    />
                    <button
                      type="button"
                      onClick={() => onStartPrivateChat()}
                      aria-label="Voice prompt"
                      className="w-7 h-7 rounded-full bg-[#FAF9FC] border border-[#EAE7F2] flex items-center justify-center text-[#5C6073] hover:text-[#7663A8] shrink-0"
                    >
                      <Mic className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="submit"
                      aria-label="Send message"
                      className="w-7 h-7 rounded-full bg-[#7663A8] hover:bg-[#655296] flex items-center justify-center text-white shrink-0 transition-colors"
                    >
                      <Send className="w-3 h-3" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Editorial Footer */}
      <footer id="about-us" className="border-t border-[#EAE7F2] bg-[#FFFFFF]">
        <div className="max-w-[1160px] mx-auto px-6 lg:px-10 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <PulseBridgeLogo size="sm" />

            <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-[13.5px] text-[#5C6073]">
              <button type="button" onClick={() => setFooterTopic('about')} className="hover:text-[#303344] transition-colors">
                About PulseBridge
              </button>
              <button type="button" onClick={() => setFooterTopic('privacy')} className="hover:text-[#303344] transition-colors">
                Privacy &amp; Safety
              </button>
              <button type="button" onClick={() => setFooterTopic('how')} className="hover:text-[#303344] transition-colors">
                How It Works
              </button>
              <button type="button" onClick={() => setFooterTopic('resources')} className="hover:text-[#303344] transition-colors">
                Support Resources
              </button>
              <button type="button" onClick={() => setFooterTopic('contact')} className="hover:text-[#303344] transition-colors">
                Contact
              </button>
              <button
                type="button"
                onClick={onOpenRolePortal}
                className="text-[#7663A8] hover:text-[#655296] font-medium transition-colors"
              >
                Role Portals
              </button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#F3F1F8] flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#7D8094]">
            <p className="font-editorial italic text-[15px] text-[#5C6073]">
              “Bridging the distance between feeling alone and finding support.”
            </p>
            <p className="flex items-center gap-1.5 text-[12px]">
              <Pause className="w-3 h-3 text-[#7663A8]" />
              Student-first emotional sanctuary
            </p>
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {footerTopic && (
        <div
          className="fixed inset-0 z-50 bg-[#303344]/30 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFooterTopic(null)}
        >
          <div
            className="max-w-[500px] w-full rounded-[24px] bg-[#FFFFFF] border border-[#EAE7F2] p-7 shadow-[0_24px_60px_-18px_rgba(48,51,68,0.22)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-editorial text-[26px] font-medium text-[#303344]">
                  {FOOTER_MODAL_CONTENT[footerTopic].title}
                </h3>
                <p className="mt-1 text-[13.5px] text-[#7663A8] font-medium">
                  {FOOTER_MODAL_CONTENT[footerTopic].subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFooterTopic(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#FAF9FC] hover:bg-[#EBE6F8] flex items-center justify-center text-[#5C6073]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-5 space-y-3 text-[14.5px] leading-[1.68] text-[#5C6073]">
              {FOOTER_MODAL_CONTENT[footerTopic].body.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-7 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setFooterTopic(null)}
                className="px-4 py-2 rounded-full border border-[#EAE7F2] text-[13.5px] font-medium text-[#5C6073] hover:text-[#303344]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setFooterTopic(null);
                  onStartPrivateChat();
                }}
                className="px-5 py-2 rounded-full bg-[#7663A8] hover:bg-[#655296] text-[13.5px] font-medium text-white"
              >
                Start Private Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
