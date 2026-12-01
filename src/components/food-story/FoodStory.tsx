'use client';
import { Component, useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import './food-story.css';

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false });
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { document.querySelector('.new-landing')?.classList.remove('food-story-ready'); }
  render() { return this.state.failed ? null : this.props.children; }
}
/** Lazy-load actual WebGL. Never replace the animation with a stretched raster. */
export default function FoodStory() {
  const [enabled, setEnabled] = useState(false);


  useEffect(() => {

    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      clearTimeout(timer); setEnabled(false);
      timer = setTimeout(() => {
        const test = document.createElement('canvas');
        const gl = test.getContext('webgl2');
        if (gl) { gl.getExtension('WEBGL_lose_context')?.loseContext(); setEnabled(true); }
      }, 100);
    };
    check();
    return () => clearTimeout(timer);
  }, []);
  return enabled ? <SceneBoundary><HeroScene /></SceneBoundary> : null;
}
