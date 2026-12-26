import React from 'react';
import AlbumSeal from './AlbumSeal.jsx';
import {awardPresentation} from '../lib/awardPresentations.js';
export default function AlbumAwardDetails({award}){const theme=awardPresentation(award.key);return <section className="pa-seal-details" style={{'--seal-light':theme.light,'--seal-deep':theme.deep}}><AlbumSeal award={award}/><h3>{award.title}</h3><p>Edición {award.year||2026}{award.tied?' · Premio compartido':''}</p><p>{theme.description||theme.tagline}</p></section>;}
