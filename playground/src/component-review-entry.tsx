import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ComponentReview } from './pages/ComponentReview';
import './styles.css';
createRoot(document.getElementById('root')!).render(createElement(ComponentReview));
