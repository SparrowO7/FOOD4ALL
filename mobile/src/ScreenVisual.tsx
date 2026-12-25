import { useRef } from 'react';
import { calm } from './Petals';

// Each screen has its own short 3D loop. A still picture is shown when motion is turned off.
const files = import.meta.glob('./assets/sv-*.{mp4,webp}', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
export type Visual = 'scan' | 'scooter' | 'tiffin' | 'veg' | 'book' | 'ngo' | 'diya' | 'label';

export default function ScreenVisual({ name }: { name: Visual }) {
  const still = useRef(calm()).current;
  const poster = files[`./assets/sv-${name}.webp`], film = files[`./assets/sv-${name}.mp4`];
  return <div className={`sv sv-${name}`} aria-hidden>
    {still || !film ? <img src={poster} alt=""/> : <video src={film} poster={poster} autoPlay muted loop playsInline disablePictureInPicture tabIndex={-1}/>}
  </div>;
}
