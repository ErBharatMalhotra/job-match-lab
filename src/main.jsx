import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-800.css';
import App from './App.jsx';
import { loadAccount, setWorkspaceAccount } from './lib/account-workspace.js';

const root = createRoot(document.getElementById('root'));
function AccountConnection({ retry }) {
  const [busy, setBusy] = React.useState(false);
  return <main style={{ maxWidth: 520, margin: '12vh auto', padding: 24 }}>
    <h1>Connect to your workspace</h1>
    <p>Account status could not be verified. Your local workspace has not been opened or changed.</p>
    <button className="button primary" disabled={busy} onClick={async () => {
      setBusy(true);
      await retry();
      setBusy(false);
    }}>{busy ? 'Checking…' : 'Retry connection'}</button>
  </main>;
}
async function boot() {
  const account = await loadAccount();
  if (!account) {
    root.render(<AccountConnection retry={boot}/>);
    return;
  }
  setWorkspaceAccount(account.user?.id);
  root.render(<React.StrictMode><App initialAccount={account}/></React.StrictMode>);
}
await boot();
