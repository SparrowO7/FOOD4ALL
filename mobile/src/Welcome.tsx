import {startDemo} from './demo';
import Auth from './Auth';
import { Petals } from './Petals';
import { Scene, Wordmark } from './Scene';

/** Everything a signed-out person sees: one scene that makes room for the login form. */
export default function Welcome({ login, held, onLogin, onBack, onFilm }: { login: boolean; held: boolean; onLogin: () => void; onBack: () => void; onFilm: () => void }) {
  return <div className="hello" data-login={login} data-held={held}>
    <div className="hello-scene"><Scene still={held} /><Petals held={held} /><div className="hello-shade" /><Wordmark /></div>
    {!login && <div className="hello-copy">
      <h1><span>The wedding ends.</span> <span>The food goes on.</span></h1>
      <p>Surplus vegetarian food from wedding lawns, carried to the people an NGO feeds.</p>
      <div className="hello-go"><button type="button" className="primary full" onClick={onLogin}>Log in</button><button type="button" className="secondary" onClick={startDemo}>Try the demo</button></div>
      <button type="button" className="text-button" onClick={onFilm}>See how food travels</button>
    </div>}
    {login && <Auth onBack={onBack} />}
  </div>;
}
