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

const account = await loadAccount();
setWorkspaceAccount(account?.user?.id);
createRoot(document.getElementById('root')).render(<React.StrictMode><App initialAccount={account}/></React.StrictMode>);
