import React,{useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import './albumModal.css';
// Browser top layer keeps album dialogs above sticky navigation and transformed routes.
export default function AlbumModal({children,label,onClose,image=false,covered=false}){
 const dialog=useRef(null),close=useRef(onClose);close.current=onClose;
 useEffect(()=>{const el=dialog.current,previous=document.activeElement,overflow=document.body.style.overflow;el.showModal();document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus();};},[]);
 return createPortal(<dialog ref={dialog} className={image?'pa-photo-dialog pa-image-overlay':'pa-profile-dialog pa-overlay player-album pa-expanded'} aria-label={label} aria-modal="true" aria-hidden={covered||undefined} inert={covered?'':undefined} onCancel={e=>{e.preventDefault();e.stopPropagation();close.current();}} onClick={e=>{if(e.target===e.currentTarget)close.current();}} onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation();}}>{children}</dialog>,document.body);
}
