import React from 'react';
import {createRoot} from 'react-dom/client';
import './styles/tokens.css';
import './styles/app.css';
import {App} from './App.jsx';
import {Boundary} from './components/ui';

createRoot(document.getElementById('root')).render(<Boundary full><App/></Boundary>);
