'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { certificates } from './Certificates';
import { projects } from './Projects';
import PortfolioInfoPanel, { type PortfolioInfoTab } from './PortfolioInfoPanel';

type Mode = 'hero' | 'case';
type CaseKind = 'project' | 'certificates';

type PortfolioCase = {
  kind: CaseKind;
  title: string;
  category: string;
  rows: [string, string, string];
  key: string;
  description: string;
  technologies: string[];
  github: string | null;
  website: string | null;
  status: string;
};

const cases: PortfolioCase[] = projects.map<PortfolioCase>(project => {
  const rows: PortfolioCase['rows'] = [
    project.category.toUpperCase(),
    project.tech.slice(0, 2).join(' / ').toUpperCase(),
    project.status.toUpperCase(),
  ];

  return {
    kind: 'project' as const,
    title: project.id === 1 ? 'SHRI MULTY' : project.title.toUpperCase(),
    category: project.category.toUpperCase(),
    rows,
    key: `// ${project.title.toLowerCase()}`,
    description: project.description,
    technologies: project.tech,
    github: project.github,
    website: project.website,
    status: project.status.toUpperCase(),
  };
}).concat({
  kind: 'certificates' as const,
  title: 'CERTIFICATES',
  category: 'CREDENTIALS',
  rows: ['10 CERTIFICATES', 'AI / ML / PROJECTS', '2026'] as [string, string, string],
  key: '// learning and achievements',
  description: 'A collection of certificates, training, and project achievements.',
  technologies: [],
  github: null,
  website: null,
  status: 'CREDENTIALS',
});

const DEFAULT_EASING = 'cubic-bezier(.2,.8,.2,1)';
const CAMERA_EASING = 'cubic-bezier(.65,0,.35,1)';
const EXIT_EASING = 'cubic-bezier(.5,0,.75,0)';

function applyFinalFrame(element: HTMLElement, frame: Keyframe) {
  for (const [property, value] of Object.entries(frame)) {
    if (value === null || value === undefined || ['offset', 'easing', 'composite'].includes(property)) continue;
    const cssProperty = property.startsWith('--')
      ? property
      : property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
    element.style.setProperty(cssProperty, String(value));
  }
}

function waitForAnimation(animation: Animation | null) {
  if (!animation) return Promise.resolve();
  return new Promise<void>(resolve => {
    if (animation.playState === 'finished') {
      resolve();
      return;
    }
    animation.addEventListener('finish', () => resolve(), { once: true });
    animation.addEventListener('cancel', () => resolve(), { once: true });
  });
}

function nextFrame() {
  return new Promise<void>(resolve => window.requestAnimationFrame(() => resolve()));
}

function delay(milliseconds: number) {
  return new Promise<void>(resolve => window.setTimeout(resolve, milliseconds));
}

function shouldReduceMotion(prefersReducedMotion: boolean, motionOverride: boolean) {
  return prefersReducedMotion && !motionOverride;
}

function subscribeToReducedMotion(onChange: () => void) {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  preference.addEventListener('change', onChange);
  return () => preference.removeEventListener('change', onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getServerReducedMotionSnapshot() {
  return false;
}

function waitForTransitionPlayback(video: HTMLVideoElement) {
  return new Promise<void>(resolve => {
    let frame = 0;
    let timeout = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      video.removeEventListener('ended', finish);
      video.removeEventListener('error', onError);
      resolve();
    };
    const onError = () => {
      console.error('Laptop Dive transition playback failed; showing the case photo instead.', video.error);
      finish();
    };
    const tick = () => {
      const progress = video.currentTime / (video.duration || 5.2);
      if (video.ended || progress >= 0.995) {
        finish();
        return;
      }
      video.playbackRate = Math.max(1.2, 1.8 + 2.4 * Math.sin(Math.PI * Math.min(progress * 1.08, 1)));
      frame = window.requestAnimationFrame(tick);
    };

    video.addEventListener('ended', finish, { once: true });
    video.addEventListener('error', onError, { once: true });
    timeout = window.setTimeout(finish, 2600);
    tick();
  });
}

function Arrow({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {direction === 'left'
        ? <path d="M19 12H5m6-6-6 6 6 6" />
        : <path d="M5 12h14m-6-6 6 6-6 6" />}
    </svg>
  );
}

export default function PortfolioExperience() {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLImageElement>(null);
  const heroArtRef = useRef<HTMLDivElement>(null);
  const casePhotoRef = useRef<HTMLImageElement>(null);
  const transitionVideoRef = useRef<HTMLVideoElement>(null);
  const laptopRef = useRef<HTMLDivElement>(null);
  const infoCloseButtonRef = useRef<HTMLButtonElement>(null);
  const previousInfoFocusRef = useRef<HTMLElement | null>(null);
  const modeRef = useRef<Mode>('hero');
  const busyRef = useRef(false);
  const infoOpenRef = useRef(false);
  const wheelLockRef = useRef(0);
  const releaseTimerRef = useRef<number | null>(null);
  const transitionIdRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const motionOverrideRef = useRef(false);
  const transitionReadyRef = useRef(false);
  const transitionBlobUrlRef = useRef<string | null>(null);
  const animationsRef = useRef(new Map<string, Animation>());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [mode, setMode] = useState<Mode>('hero');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );
  const [isScreenVisible, setIsScreenVisible] = useState(false);
  const [infoTab, setInfoTab] = useState<PortfolioInfoTab | null>(null);
  const isInfoOpen = infoTab !== null;
  const activeCase = cases[activeIndex];

  const resetHeroParallax = useCallback(() => {
    const heroArt = heroArtRef.current;
    if (!heroArt) return;
    heroArt.style.removeProperty('translate');
    heroArt.style.removeProperty('scale');
  }, []);

  const openInfo = useCallback((tab: PortfolioInfoTab) => {
    previousInfoFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    infoOpenRef.current = true;
    resetHeroParallax();
    setInfoTab(tab);
  }, [resetHeroParallax]);

  const closeInfo = useCallback(() => {
    infoOpenRef.current = false;
    setInfoTab(null);
  }, []);

  useEffect(() => {
    if (isInfoOpen) {
      infoCloseButtonRef.current?.focus({ preventScroll: true });
      return;
    }

    previousInfoFocusRef.current?.focus({ preventScroll: true });
    previousInfoFocusRef.current = null;
  }, [isInfoOpen]);

  const playAnimation = useCallback((
    key: string,
    element: HTMLElement | null,
    keyframes: Keyframe[],
    options: KeyframeAnimationOptions = {},
  ) => {
    const previous = animationsRef.current.get(key);
    if (!element) {
      previous?.cancel();
      animationsRef.current.delete(key);
      return null;
    }

    if (shouldReduceMotion(reducedMotionRef.current, motionOverrideRef.current)) {
      applyFinalFrame(element, keyframes[keyframes.length - 1]);
      previous?.cancel();
      animationsRef.current.delete(key);
      return null;
    }

    const animation = element.animate(keyframes, {
      ...options,
      duration: options.duration ?? 500,
      easing: options.easing ?? DEFAULT_EASING,
      fill: 'both',
    });
    previous?.cancel();
    animationsRef.current.set(key, animation);
    return animation;
  }, []);

  const positionFrame = useCallback((nextMode: Mode, duration = 0, easing = CAMERA_EASING): Animation | null => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    if (!frame || !stage) return null;

    const width = window.innerWidth;
    const height = window.innerHeight;
    let scale: number;
    let x: number;
    let y: number;
    let masks = { mt: 0, m0: 0, mb: 0, ms: 0 };
    const unit = Math.min(width / 1440, height / 900);

    if (width > 820) {
      const cover = Math.max(width / 1440, height / 810);
      if (nextMode === 'hero') {
        scale = cover;
        x = (width - 1440 * scale) / 2;
        y = 0;
        masks = { mt: 0, m0: 0, mb: 0, ms: 0 };
      } else {
        const top = 66 * unit;
        const fit = (height - top - 28 * unit) / (762 - 79);
        if (fit >= cover) {
          scale = cover;
          y = Math.min(0, Math.max(height - 810 * scale, top - 79 * scale));
        } else {
          scale = fit;
          y = top - 79 * scale;
        }
        x = (width - 1440 * scale) / 2;
        masks = { mt: 110, m0: 0, mb: 60, ms: 170 };
      }
    } else if (nextMode === 'hero') {
      scale = Math.min(width / 650, 0.62 * height / 810);
      x = width / 2 - 805 * scale;
      y = height - 790 * scale;
      masks = { mt: 190, m0: 0, mb: 0, ms: 140 };
    } else {
      const navHeight = 0.022 * height + 64;
      const ticketHeight = stage.querySelector<HTMLElement>('.case-ticket')?.offsetHeight ?? 136;
      const descriptionHeight = stage.querySelector<HTMLElement>('.case-description')?.offsetHeight ?? 60;
      const uiBottom = 62 + ticketHeight + 18 + Math.max(60, descriptionHeight) + 14;
      stage.style.setProperty('--ticket-height', `${ticketHeight}px`);
      scale = Math.min(
        (width - 28) / 905,
        Math.max(0.2, (height - navHeight - uiBottom) / (762 - 95)),
      );
      x = width / 2 - 720 * scale;
      y = height - navHeight - 762 * scale;
      masks = { mt: 40, m0: 48, mb: 70, ms: 140 };
    }

    stage.style.setProperty('--portfolio-unit', String(unit));
    stage.style.setProperty('--portfolio-ui-x', `${(width - 1440 * unit) / 2}px`);
    const target: Keyframe = {
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      '--mt': `${masks.mt}px`,
      '--m0': `${masks.m0}px`,
      '--mb': `${masks.mb}px`,
      '--ms': `${masks.ms}px`,
    };

    if (duration === 0 || shouldReduceMotion(reducedMotionRef.current, motionOverrideRef.current)) {
      animationsRef.current.get('frame')?.cancel();
      animationsRef.current.delete('frame');
      applyFinalFrame(frame, target);
      return null;
    }

    const current = getComputedStyle(frame);
    return playAnimation('frame', frame, [{
      transform: current.transform,
      '--mt': current.getPropertyValue('--mt'),
      '--m0': current.getPropertyValue('--m0'),
      '--mb': current.getPropertyValue('--mb'),
      '--ms': current.getPropertyValue('--ms'),
    }, target], { duration, easing });
  }, [playAnimation]);

  const positionLaptop = useCallback((nextMode: Mode, duration = 0, easing = CAMERA_EASING) => {
    const laptop = laptopRef.current;
    if (!laptop) return null;
    const current = getComputedStyle(laptop);
    return playAnimation('laptop', laptop, [
      { opacity: current.opacity },
      { opacity: nextMode === 'case' ? 1 : 0 },
    ], { duration, easing });
  }, [playAnimation]);

  const releaseBusy = useCallback((delay: number) => {
    if (releaseTimerRef.current !== null) window.clearTimeout(releaseTimerRef.current);
    releaseTimerRef.current = window.setTimeout(() => {
      motionOverrideRef.current = false;
      busyRef.current = false;
      stageRef.current?.classList.remove('is-busy');
      positionFrame(modeRef.current);
      positionLaptop(modeRef.current);
    }, delay);
  }, [positionFrame, positionLaptop]);

  const animateHeroUiIn = useCallback((startDelay = 0, revealHeroPhoto = false) => {
    const stage = stageRef.current;
    if (!stage) return;
    if (revealHeroPhoto) {
      playAnimation('hero-art-in', heroArtRef.current, [
        { opacity: 0, transform: 'scale(1.06)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' },
      ], { duration: 1500 });
    }
    stage.querySelectorAll<HTMLElement>('.nav-tag').forEach((tag, index) => {
      playAnimation(`nav-in-${index}`, tag, [
        { opacity: 0, transform: 'translateY(-40px) rotate(-4deg)' },
        { opacity: 1, transform: 'none' },
      ], {
        duration: 700,
        delay: startDelay + 120 + index * 80,
        easing: 'cubic-bezier(.3,1.5,.5,1)',
      });
    });
    playAnimation('hint-in', stage.querySelector<HTMLElement>('.scroll-hint'), [
      { opacity: 0 },
      { opacity: 0.85 },
    ], { duration: 600, delay: startDelay + 1800 });
    playAnimation('hint-bead', stage.querySelector<HTMLElement>('.hint-line i'), [
      { top: '0%' },
      { top: '100%' },
    ], {
      duration: 1600,
      easing: 'cubic-bezier(.6,0,.4,1)',
      iterations: Infinity,
    });
  }, [playAnimation]);

  const animateDescription = useCallback((keyPrefix: string, delayStart: number, direction: 'in' | 'out') => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.querySelectorAll<HTMLElement>('.case-description > *').forEach((line, index) => {
      const start = direction === 'in'
        ? { opacity: 0, transform: 'translateY(14px)' }
        : { opacity: 1, transform: 'translateY(0)' };
      const end = direction === 'in'
        ? { opacity: 1, transform: 'translateY(0)' }
        : { opacity: 0, transform: 'translateY(-10px)' };
      playAnimation(`${keyPrefix}-${index}`, line, [start, end], {
        duration: direction === 'in' ? 600 : 300,
        delay: delayStart + index * (direction === 'in' ? 70 : 40),
        easing: direction === 'in' ? DEFAULT_EASING : EXIT_EASING,
      });
    });
  }, [playAnimation]);

  const animateTicketIn = useCallback((delayStart: number) => {
    const ticket = stageRef.current?.querySelector<HTMLElement>('.case-ticket') ?? null;
    playAnimation('ticket', ticket, [
      { opacity: 0, transform: 'translateY(-60px) rotate(-6deg)' },
      { offset: 0.7, opacity: 1, transform: 'translateY(6px) rotate(1.2deg)' },
      { opacity: 1, transform: 'none' },
    ], {
      duration: 800,
      delay: delayStart,
      easing: DEFAULT_EASING,
    });
  }, [playAnimation]);

  const animateCaseArrival = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    setIsScreenVisible(true);
    const caseUi = stage.querySelector<HTMLElement>('.case-ui');
    const centerLogo = stage.querySelector<HTMLElement>('.center-logo');
    const flash = stage.querySelector<HTMLElement>('.screen-flash');
    const laptopDisplay = stage.querySelector<HTMLElement>('.laptop-display');
    const content = stage.querySelector<HTMLElement>('.case-preview');
    const navButtons = stage.querySelectorAll<HTMLElement>('.case-nav');
    positionLaptop('case', 300);
    playAnimation('case-ui-in', caseUi, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
    playAnimation('center-logo-in', centerLogo, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
    playAnimation('screen-display-in', laptopDisplay, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    navButtons.forEach((button, index) => {
      playAnimation(`case-nav-in-${index}`, button, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    });
    playAnimation('screen-flash', flash, [
      { opacity: 0 },
      { opacity: 0.55 },
      { opacity: 0 },
    ], { duration: 600, easing: 'ease-out' });
    playAnimation('screen-content', content, [
      { opacity: 0, transform: 'scale(1.06)' },
      { opacity: 1, transform: 'scale(1)' },
    ], { duration: 700 });
    animateTicketIn(150);
    animateDescription('description-in', 250, 'in');
  }, [animateDescription, animateTicketIn, playAnimation, positionLaptop]);

  const enterPortfolio = useCallback(async (allowMotion = false) => {
    const stage = stageRef.current;
    if (busyRef.current || modeRef.current === 'case' || !stage?.classList.contains('is-ready')) return;
    resetHeroParallax();
    busyRef.current = true;
    stage.classList.add('is-busy');
    const transitionId = ++transitionIdRef.current;
    motionOverrideRef.current = allowMotion;
    const reduced = shouldReduceMotion(reducedMotionRef.current, motionOverrideRef.current);
    const heroArt = heroArtRef.current;
    const gradient = stage.querySelector<HTMLElement>('.stage-gradient');
    const transitionVideo = transitionVideoRef.current;
    const casePhoto = casePhotoRef.current;

    playAnimation('hint-out', stage.querySelector<HTMLElement>('.scroll-hint'), [
      { opacity: getComputedStyle(stage.querySelector<HTMLElement>('.scroll-hint') as HTMLElement).opacity },
      { opacity: 0 },
    ], { duration: 180 });
    if (gradient) {
      playAnimation('stage-gradient', gradient, [
        { opacity: getComputedStyle(gradient).opacity },
        { opacity: 1 },
      ], { duration: 1600, easing: CAMERA_EASING });
    }

    const showStillCase = async () => {
      if (transitionId !== transitionIdRef.current) return;
      modeRef.current = 'case';
      setMode('case');
      positionFrame('case');
      if (transitionVideo) {
        transitionVideo.pause();
        transitionVideo.style.opacity = '0';
      }
      const style = casePhoto ? getComputedStyle(casePhoto) : null;
      const photoAnimation = playAnimation('case-photo-state', casePhoto, [
        { opacity: style?.opacity ?? '0', filter: style?.filter ?? 'blur(0px)' },
        { opacity: 1, filter: 'blur(0px)' },
      ], { duration: reduced ? 0 : 500, easing: CAMERA_EASING });
      await waitForAnimation(photoAnimation);
      if (transitionId !== transitionIdRef.current) return;
      if (heroArt) heroArt.style.visibility = 'hidden';
      animateCaseArrival();
      releaseBusy(reduced ? 0 : 700);
    };

    if (reduced) {
      await showStillCase();
      return;
    }

    await delay(330);
    if (transitionId !== transitionIdRef.current) return;
    modeRef.current = 'case';
    setMode('case');
    if (!transitionVideo || !transitionReadyRef.current) {
      await showStillCase();
      return;
    }

    transitionVideo.currentTime = 0;
    transitionVideo.style.opacity = '1';
    await nextFrame();
    await nextFrame();
    await delay(140);
    if (transitionId !== transitionIdRef.current) return;
    if (heroArt) heroArt.style.visibility = 'hidden';
    try {
      await transitionVideo.play();
    } catch (error) {
      console.error('Laptop Dive transition clip could not play; the still-photo fallback will be used.', error);
      await showStillCase();
      return;
    }

    const frameAnimation = positionFrame('case', 1600, CAMERA_EASING);
    const laptopAnimation = positionLaptop('case', 1600, CAMERA_EASING);
    await Promise.all([
      waitForAnimation(frameAnimation),
      waitForAnimation(laptopAnimation),
      waitForTransitionPlayback(transitionVideo),
    ]);
    if (transitionId !== transitionIdRef.current) return;
    transitionVideo.pause();
    const photoStyle = casePhoto ? getComputedStyle(casePhoto) : null;
    const photoAnimation = playAnimation('case-photo-state', casePhoto, [
      { opacity: photoStyle?.opacity ?? '0', filter: photoStyle?.filter ?? 'blur(0px)' },
      { opacity: 1, filter: 'blur(0px)' },
    ], { duration: 160, easing: CAMERA_EASING });
    transitionVideo.style.opacity = '0';
    await waitForAnimation(photoAnimation);
    if (transitionId !== transitionIdRef.current) return;
    animateCaseArrival();
    releaseBusy(700);
  }, [animateCaseArrival, playAnimation, positionFrame, positionLaptop, releaseBusy, resetHeroParallax]);

  const returnToStudio = useCallback(async () => {
    const stage = stageRef.current;
    if (busyRef.current || modeRef.current === 'hero' || !stage) return;
    busyRef.current = true;
    stage.classList.add('is-busy');
    const transitionId = ++transitionIdRef.current;
    const reduced = shouldReduceMotion(reducedMotionRef.current, motionOverrideRef.current);
    resetHeroParallax();
    const screen = stage.querySelector<HTMLElement>('.laptop-display');
    const ticket = stage.querySelector<HTMLElement>('.case-ticket');
    const heroArt = heroArtRef.current;
    const gradient = stage.querySelector<HTMLElement>('.stage-gradient');
    const casePhoto = casePhotoRef.current;
    const screenStyle = screen ? getComputedStyle(screen) : null;
    if (ticket) {
      const style = getComputedStyle(ticket);
      playAnimation('ticket-out', ticket, [
        { opacity: style.opacity, transform: style.transform },
        { opacity: 0, transform: 'translateY(-40px) rotate(4deg)' },
      ], { duration: 380, easing: EXIT_EASING });
    }
    animateDescription('description-out', 0, 'out');
    const screenAnimation = playAnimation('screen-out', screen, [
      { opacity: screenStyle?.opacity ?? '1' },
      { opacity: 0 },
    ], { duration: 300 });

    if (reduced) {
      modeRef.current = 'hero';
      setMode('hero');
      setIsScreenVisible(false);
      positionFrame('hero');
      positionLaptop('hero');
      stage.querySelectorAll('video').forEach(video => {
        video.pause();
        if (video.readyState > 0) video.currentTime = 0;
      });
      if (transitionVideoRef.current) transitionVideoRef.current.style.opacity = '0';
      if (heroArt) heroArt.style.visibility = 'visible';
      playAnimation('stage-gradient', gradient, [
        { opacity: gradient ? getComputedStyle(gradient).opacity : '1', filter: 'blur(0px)' },
        { opacity: 0, filter: 'blur(12px)' },
      ], { duration: 800, easing: CAMERA_EASING });
      playAnimation('case-photo-state', casePhoto, [
        { opacity: casePhoto ? getComputedStyle(casePhoto).opacity : '1', filter: 'blur(0px)' },
        { opacity: 0, filter: 'blur(12px)' },
      ], { duration: 800, easing: CAMERA_EASING });
      playAnimation('hero-art', heroArt, [
        { opacity: 0, transform: 'scale(1.12)', filter: 'blur(8px)' },
        { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' },
      ], { duration: 900, delay: 150, easing: CAMERA_EASING });
      animateHeroUiIn();
      releaseBusy(0);
      return;
    }

    await waitForAnimation(screenAnimation);
    if (transitionId !== transitionIdRef.current) return;
    stage.querySelectorAll('video').forEach(video => {
      video.pause();
      if (video.readyState > 0) video.currentTime = 0;
    });
    if (transitionVideoRef.current) transitionVideoRef.current.style.opacity = '0';
    modeRef.current = 'hero';
    setMode('hero');
    setIsScreenVisible(false);
    if (heroArt) heroArt.style.visibility = 'visible';
    const frameAnimation = positionFrame('hero', 900, CAMERA_EASING);
    positionLaptop('hero', 900, CAMERA_EASING);
    playAnimation('stage-gradient', gradient, [
      { opacity: gradient ? getComputedStyle(gradient).opacity : '1', filter: 'blur(0px)' },
      { opacity: 0, filter: 'blur(12px)' },
    ], { duration: 800, easing: CAMERA_EASING });
    playAnimation('case-photo-state', casePhoto, [
      { opacity: casePhoto ? getComputedStyle(casePhoto).opacity : '1', filter: 'blur(0px)' },
      { opacity: 0, filter: 'blur(12px)' },
    ], { duration: 800, easing: CAMERA_EASING });
    playAnimation('hero-art', heroArt, [
      { opacity: 0, transform: 'scale(1.12)', filter: 'blur(8px)' },
      { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' },
    ], { duration: 900, delay: 150, easing: CAMERA_EASING });
    window.setTimeout(() => {
      if (transitionId === transitionIdRef.current) animateHeroUiIn();
    }, 250);
    await waitForAnimation(frameAnimation);
    if (transitionId === transitionIdRef.current) releaseBusy(1000);
  }, [animateDescription, animateHeroUiIn, playAnimation, positionFrame, positionLaptop, releaseBusy, resetHeroParallax]);

  const changeCase = useCallback(async (offset: number) => {
    if (busyRef.current || modeRef.current !== 'case') return;
    if (offset < 0 && activeIndex === 0) {
      returnToStudio();
      return;
    }

    busyRef.current = true;
    stageRef.current?.classList.add('is-busy');
    const transitionId = ++transitionIdRef.current;
    const nextIndex = (activeIndex + offset + cases.length) % cases.length;
    const stage = stageRef.current;
    const ticket = stage?.querySelector<HTMLElement>('.case-ticket');
    const preview = stage?.querySelector<HTMLElement>('.case-preview');
    if (ticket) {
      const style = getComputedStyle(ticket);
      playAnimation('ticket-out', ticket, [
        { opacity: style.opacity, transform: style.transform },
        { opacity: 0, transform: 'translateY(-40px) rotate(4deg)' },
      ], { duration: 380, easing: EXIT_EASING });
    }
    animateDescription('description-out', 0, 'out');
    if (preview) {
      const style = getComputedStyle(preview);
      playAnimation('screen-content', preview, [
        { opacity: style.opacity, transform: style.transform },
        { opacity: 0, transform: 'scale(.98)' },
      ], { duration: 350 });
    }
    await delay(shouldReduceMotion(reducedMotionRef.current, motionOverrideRef.current) ? 0 : 380);
    if (transitionId !== transitionIdRef.current || !stage) return;
    stage.querySelectorAll('video').forEach(video => {
      video.pause();
      if (video.readyState > 0) video.currentTime = 0;
    });
    const flash = stage.querySelector<HTMLElement>('.screen-flash');
    const flashAnimation = playAnimation('screen-flash', flash, [
      { opacity: 0 },
      { opacity: 0.35 },
      { opacity: 0 },
    ], { duration: 420, easing: 'ease-out' });
    await waitForAnimation(flashAnimation);
    if (transitionId !== transitionIdRef.current) return;
    setActiveIndex(nextIndex);
    await nextFrame();
    await nextFrame();
    if (transitionId !== transitionIdRef.current) return;
    const newPreview = stage.querySelector<HTMLElement>('.case-preview');
    playAnimation('screen-content', newPreview, [
      { opacity: 0, transform: 'scale(1.04)' },
      { opacity: 1, transform: 'scale(1)' },
    ], { duration: 500 });
    animateTicketIn(0);
    animateDescription('description-in', 80, 'in');
    releaseBusy(520);
  }, [activeIndex, animateDescription, animateTicketIn, playAnimation, releaseBusy, returnToStudio]);

  const nextCase = useCallback(() => changeCase(1), [changeCase]);
  const previousCase = useCallback(() => changeCase(-1), [changeCase]);

  useEffect(() => {
    const animations = animationsRef.current;
    const transitionVideo = transitionVideoRef.current;
    const root = document.documentElement;
    const body = document.body;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousRootHeight = root.style.height;
    const previousBodyHeight = body.style.height;
    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    root.style.height = '100%';
    body.style.height = '100%';
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
    };
    reducedMotionRef.current = motionPreference.matches;
    motionPreference.addEventListener('change', updateMotionPreference);
    const updatePosition = () => {
      if (busyRef.current) return;
      positionFrame(modeRef.current);
      positionLaptop(modeRef.current);
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);

    let cancelled = false;
    const reveal = () => {
      const stage = stageRef.current;
      if (cancelled || !stage || stage.dataset.in === 'true') return;
      stage.dataset.in = 'true';
      setIsReady(true);
      animateHeroUiIn(0, true);
    };
    const imageReady = new Promise<void>(resolve => {
      const image = portraitRef.current;
      if (!image || image.complete) {
        resolve();
        return;
      }
      image.addEventListener('load', () => resolve(), { once: true });
      image.addEventListener('error', () => resolve(), { once: true });
    });
    const fontsReady = document.fonts ? document.fonts.ready.then(() => undefined) : Promise.resolve();
    const raceTimeout = window.setTimeout(reveal, 2500);
    const failsafeTimeout = window.setTimeout(reveal, 4000);
    Promise.all([imageReady, fontsReady]).then(() => window.requestAnimationFrame(reveal));

    return () => {
      cancelled = true;
      window.clearTimeout(raceTimeout);
      window.clearTimeout(failsafeTimeout);
      if (releaseTimerRef.current !== null) window.clearTimeout(releaseTimerRef.current);
      transitionIdRef.current += 1;
      animations.forEach(animation => animation.cancel());
      animations.clear();
      window.removeEventListener('resize', updatePosition);
      motionPreference.removeEventListener('change', updateMotionPreference);
      transitionVideo?.pause();
      root.style.overflow = previousRootOverflow;
      body.style.overflow = previousBodyOverflow;
      root.style.height = previousRootHeight;
      body.style.height = previousBodyHeight;
    };
  }, [animateHeroUiIn, positionFrame, positionLaptop]);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    const video = transitionVideoRef.current;
    if (!video) return;
    const videoElement = video;

    const preload = async () => {
      try {
        const response = await fetch('/media/laptop-dive-transition.mp4');
        if (!response.ok) {
          throw new Error(`Transition clip request failed with status ${response.status}`);
        }
        const blob = await response.blob();
        if (cancelled) return;
        const blobUrl = URL.createObjectURL(blob);
        objectUrl = blobUrl;
        transitionBlobUrlRef.current = blobUrl;
        await new Promise<void>((resolve, reject) => {
          function onReady() {
            videoElement.removeEventListener('error', onError);
            resolve();
          }
          function onError() {
            videoElement.removeEventListener('canplay', onReady);
            reject(new Error('Transition clip could not be decoded'));
          }
          videoElement.addEventListener('canplay', onReady, { once: true });
          videoElement.addEventListener('error', onError, { once: true });
          videoElement.src = blobUrl;
          videoElement.load();
        });
        if (!cancelled) transitionReadyRef.current = true;
      } catch (error) {
        if (cancelled) return;
        transitionReadyRef.current = false;
        console.error('Laptop Dive transition clip could not be loaded; the still-photo fallback will be used.', error);
      }
    };

    void preload();
    return () => {
      cancelled = true;
      videoElement.pause();
      transitionReadyRef.current = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (transitionBlobUrlRef.current === objectUrl) transitionBlobUrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const onWheel = (event: WheelEvent) => {
      if (infoOpenRef.current) return;
      event.preventDefault();
      if (Math.abs(event.deltaY) < 18 || Date.now() - wheelLockRef.current < 900) return;
      wheelLockRef.current = Date.now();
      if (modeRef.current === 'hero') {
        if (event.deltaY > 0) enterPortfolio();
      } else if (event.deltaY > 0) {
        nextCase();
      } else {
        previousCase();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (infoOpenRef.current) {
        if (event.key === 'Escape') closeInfo();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (['ArrowDown', 'PageDown', ' '].includes(event.key)) {
        event.preventDefault();
        if (modeRef.current === 'hero') enterPortfolio();
        else nextCase();
      } else if (['ArrowUp', 'PageUp'].includes(event.key)) {
        event.preventDefault();
        if (modeRef.current === 'case') previousCase();
      } else if (['ArrowRight'].includes(event.key)) {
        event.preventDefault();
        if (modeRef.current === 'case') nextCase();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (modeRef.current === 'case') previousCase();
      } else if (event.key === 'Escape' && modeRef.current === 'case') {
        returnToStudio();
      }
    };
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };
    const onTouchEnd = (event: TouchEvent) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || infoOpenRef.current) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
      if (modeRef.current === 'hero') {
        if (dy <= -40) enterPortfolio();
      } else if (dy < 0 || dx < 0) {
        nextCase();
      } else {
        previousCase();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });

    let parallaxFrame = 0;
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (event: PointerEvent) => {
      if (
        shouldReduceMotion(reducedMotionRef.current, motionOverrideRef.current)
        || window.innerWidth <= 820
        || modeRef.current !== 'hero'
        || infoOpenRef.current
      ) {
        resetHeroParallax();
        return;
      }

      pointerX = event.clientX / window.innerWidth - 0.5;
      pointerY = event.clientY / window.innerHeight - 0.5;
      if (parallaxFrame) return;
      parallaxFrame = window.requestAnimationFrame(() => {
        parallaxFrame = 0;
        const heroArt = heroArtRef.current;
        if (!heroArt) return;
        heroArt.style.setProperty('scale', '1.02');
        heroArt.style.setProperty('translate', `${-pointerX * 14}px ${-pointerY * 8}px`);
      });
    };
    const onPointerLeave = () => resetHeroParallax();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    stage?.addEventListener('pointerleave', onPointerLeave);

    const hoverAnimations: Array<{ element: HTMLElement; type: string; handler: EventListener }> = [];
    stage?.querySelectorAll<HTMLElement>('.nav-tag').forEach((tag, index) => {
      const enter = () => {
        const style = getComputedStyle(tag);
        playAnimation(`nav-hover-${index}`, tag, [
          { transform: style.transform, boxShadow: style.boxShadow },
          { transform: 'translateY(-2px) rotate(-1.5deg)', boxShadow: '0 5px 0 rgba(0,0,0,.22), 0 10px 18px rgba(0,0,0,.2)' },
        ], { duration: 250 });
      };
      const leave = () => {
        const style = getComputedStyle(tag);
        playAnimation(`nav-hover-${index}`, tag, [
          { transform: style.transform, boxShadow: style.boxShadow },
          { transform: 'none', boxShadow: '0 3px 0 rgba(0,0,0,.18), 0 6px 14px rgba(0,0,0,.18)' },
        ], { duration: 250 });
      };
      const down = () => {
        const style = getComputedStyle(tag);
        playAnimation(`nav-active-${index}`, tag, [
          { transform: style.transform, boxShadow: style.boxShadow },
          { transform: 'translateY(1px)', boxShadow: '0 1px 0 rgba(0,0,0,.2)' },
        ], { duration: 120 });
      };
      const up = () => {
        if (tag.matches(':hover')) enter();
        else leave();
      };
      tag.addEventListener('pointerenter', enter);
      tag.addEventListener('pointerleave', leave);
      tag.addEventListener('pointerdown', down);
      tag.addEventListener('pointerup', up);
      hoverAnimations.push(
        { element: tag, type: 'pointerenter', handler: enter },
        { element: tag, type: 'pointerleave', handler: leave },
        { element: tag, type: 'pointerdown', handler: down },
        { element: tag, type: 'pointerup', handler: up },
      );
    });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('pointermove', onPointerMove);
      stage?.removeEventListener('pointerleave', onPointerLeave);
      if (parallaxFrame) window.cancelAnimationFrame(parallaxFrame);
      hoverAnimations.forEach(({ element, type, handler }) => element.removeEventListener(type, handler));
    };
  }, [closeInfo, enterPortfolio, nextCase, playAnimation, previousCase, resetHeroParallax, returnToStudio]);

  return (
    <main
      ref={stageRef}
      className={`portfolio-stage${mode === 'case' ? ' is-case' : ''}${isReady ? ' is-ready' : ''}${isInfoOpen ? ' is-info-open' : ''}`}
      aria-label="Atharvshish Barwat portfolio"
    >
      <div className="stage-gradient" aria-hidden="true" />
      <div ref={frameRef} className="portfolio-frame">
        <div ref={heroArtRef} className="hero-art" aria-hidden={mode === 'case'}>
          <Image
            ref={portraitRef}
            className="hero-plate"
            src="/images/portfolio-banner-start.png"
            width={1365}
            height={768}
            unoptimized
            loading="eager"
            alt="Atharvshish Barwat's burgundy full-stack developer portfolio banner"
          />
          <div className="hero-banner-hitareas" aria-label="Hero navigation">
            <button type="button" className="hero-banner-hitarea hero-banner-studio" onClick={returnToStudio} aria-label="My studio" />
            <button type="button" className="hero-banner-hitarea hero-banner-portfolio" onClick={() => enterPortfolio()} aria-label="Portfolio" />
            <button type="button" className="hero-banner-hitarea hero-banner-about" onClick={() => openInfo('About')} aria-label="About me" />
            <button type="button" className="hero-banner-hitarea hero-banner-contacts" onClick={() => openInfo('Contact')} aria-label="Contacts" />
            <button type="button" className="hero-banner-hitarea hero-banner-discuss" onClick={() => openInfo('Contact')} aria-label="Discuss a project" />
          </div>
        </div>

        <video
          ref={transitionVideoRef}
          className="transition-clip"
          muted
          playsInline
          preload="none"
          aria-hidden="true"
        />
        <Image
          ref={casePhotoRef}
          className="case-photo"
          src="/images/laptop-case.png"
          width={2048}
          height={1360}
          unoptimized
          loading="eager"
          alt=""
          aria-hidden="true"
        />

        <div
          ref={laptopRef}
          className="laptop"
          aria-label={mode === 'case' ? `Project ${activeCase.title}` : 'Portfolio preview'}
          aria-hidden={!isScreenVisible}
          inert={!isScreenVisible}
        >
          <div className="laptop-lid">
            <span className="laptop-camera" aria-hidden="true" />
            <div className="laptop-display">
              <div className={`case-preview case-preview-${activeIndex}${activeCase.website ? ' is-website' : ''}`}>
              <div className="preview-topbar">
                {activeCase.website ? (
                  <>
                    <span className="browser-dots" aria-hidden="true"><i /><i /><i /></span>
                    <span className="browser-address">
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <rect x="3" y="7" width="10" height="7" rx="1" />
                        <path d="M5 7V5a3 3 0 0 1 6 0v2" />
                      </svg>
                      {activeCase.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </span>
                    <a
                      className="website-open"
                      href={activeCase.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={event => event.stopPropagation()}
                    >
                      open ↗
                    </a>
                  </>
                ) : (
                  <>
                    <span>{activeCase.kind === 'certificates' ? 'ATHARVSHISH / CERTIFICATES' : 'ATHARVSHISH / SELECTED WORK'}</span>
                    <span>{String(activeIndex + 1).padStart(2, '0')} — {String(cases.length).padStart(2, '0')}</span>
                  </>
                )}
              </div>
              {isScreenVisible && activeCase.website && (
                <iframe
                  className="project-website"
                  src={activeCase.website}
                  title={`${activeCase.title} live website`}
                  loading="eager"
                  referrerPolicy="no-referrer"
                />
              )}
              {activeCase.kind === 'certificates' && (
                <section className="certificate-screen" aria-label="Certificates and credentials">
                  <header className="certificate-screen-heading">
                    <div>
                      <span>PORTFOLIO / CREDENTIALS</span>
                      <h2>Certificates &amp; Achievements</h2>
                    </div>
                    <a href="/certificates" target="_blank" rel="noopener noreferrer" onClick={event => event.stopPropagation()}>
                      VIEW ALL ↗
                    </a>
                  </header>
                  <div className="certificate-screen-grid">
                    {certificates.map(certificate => (
                      <a
                        key={certificate.id}
                        className="certificate-screen-card"
                        href={`/certificates/${encodeURIComponent(certificate.fileName)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={event => event.stopPropagation()}
                      >
                        <span className="certificate-screen-preview">
                          {certificate.fileName.toLowerCase().endsWith('.png')
                            ? <Image
                                src={`/certificates/${encodeURIComponent(certificate.fileName)}`}
                                width={240}
                                height={150}
                                unoptimized
                                alt=""
                              />
                            : <b>PDF</b>}
                        </span>
                        <strong>{certificate.title}</strong>
                        <small>{certificate.issuer}</small>
                      </a>
                    ))}
                  </div>
                  <button type="button" className="screen-hit" aria-label="Go to next project" onClick={nextCase} />
                </section>
              )}
              {activeCase.kind === 'project' && !activeCase.website && (
                <>
                  <div className="preview-content">
                    <div className="preview-copy">
                      <div className="preview-eyebrow">{activeCase.category} / {activeCase.status}</div>
                      <h2>{activeCase.title}</h2>
                      <p>{activeCase.description}</p>
                      <div className="preview-tech">
                        {activeCase.technologies.map(technology => <span key={technology}>{technology}</span>)}
                      </div>
                      {activeCase.github && (
                        <a
                          className="preview-link"
                          href={activeCase.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={event => event.stopPropagation()}
                        >
                          View project source <span aria-hidden="true">↗</span>
                        </a>
                      )}
                    </div>
                    <div className="preview-visual" aria-hidden="true">
                      <div className="visual-orbit orbit-one" />
                      <div className="visual-orbit orbit-two" />
                      <div className="visual-core">{String(activeIndex + 1).padStart(2, '0')}</div>
                      <div className="visual-crosshair" />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="screen-hit"
                    aria-label="Go to next project"
                    onClick={nextCase}
                  />
                </>
              )}
              </div>
              <div className="screen-flash" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      <div className="portfolio-ui">
        <nav className="portfolio-nav" aria-label="Portfolio navigation">
          <button className="nav-tag nav-studio" onClick={returnToStudio}>my studio</button>
          <button className="nav-tag nav-portfolio" onClick={() => enterPortfolio()}>portfolio</button>
          <button className="nav-tag nav-about" onClick={() => openInfo('About')}>about me</button>
          <button className="nav-tag nav-contacts" onClick={() => openInfo('Contact')}>contacts</button>
          <button className="nav-tag nav-discuss" onClick={() => openInfo('Contact')}>discuss a project</button>
        </nav>

        <button className="center-logo" onClick={returnToStudio} aria-label="Return to studio">
          ATHARVSHISH
        </button>
        <div className="mobile-wordmark" aria-hidden={mode === 'case'}>ATHARVSHISH</div>
        <div className="mobile-script" aria-hidden={mode === 'case'}>Dream. Build.</div>
        <div className="mobile-badge" aria-hidden={mode === 'case'}>
          <strong>ATHARVSHISH BARWAT</strong>
          FULL STACK // AI &amp; ML
          <span>AMRAVATI, INDIA · 2026</span>
        </div>

        <div className="scroll-hint" aria-hidden={mode === 'case'}>
          <span className="hint-line"><i /></span>
          <span>scroll into the work</span>
        </div>

        {prefersReducedMotion && mode === 'hero' && (
          <button
            type="button"
            className="motion-opt-in"
            onClick={() => enterPortfolio(true)}
          >
            Play intro animation
          </button>
        )}

        <div className="case-ui" aria-hidden={mode !== 'case'}>
          <div className="case-ticket" key={activeCase.title}>
            <i className="ticket-hole hole-one" /><i className="ticket-hole hole-two" />
            <i className="ticket-hole hole-three" /><i className="ticket-hole hole-four" />
            <h2>{activeCase.title}</h2>
            <div className="ticket-rows">
              {activeCase.rows.map(row => <span key={row}>{row}</span>)}
            </div>
          </div>
          <div className="case-description" key={`${activeCase.title}-description`}>
            <b>{activeCase.key}</b>
            <p>{activeCase.description}</p>
            <span className="case-count">
              {String(activeIndex + 1).padStart(2, '0')} / {String(cases.length).padStart(2, '0')}
            </span>
          </div>
          <button
            type="button"
            className={`case-nav case-prev${activeIndex === 0 ? ' is-dim' : ''}`}
            onClick={previousCase}
            aria-label={activeIndex === 0 ? 'Return to studio' : 'Previous project'}
          >
            <span className="case-circle"><Arrow direction="left" /></span>
            <span className="case-nav-label">{activeIndex === 0 ? <>back to<br />studio</> : <>previous<br />case</>}</span>
          </button>
          <button type="button" className="case-nav case-next" onClick={nextCase} aria-label="Next project">
            <span className="case-circle"><Arrow direction="right" /></span>
            <span className="case-nav-label">next<br />case</span>
          </button>
        </div>

      </div>

      {infoTab && (
        <PortfolioInfoPanel
          activeTab={infoTab}
          closeButtonRef={infoCloseButtonRef}
          onClose={closeInfo}
          onTabChange={setInfoTab}
        />
      )}
    </main>
  );
}
