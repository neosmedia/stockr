import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
// One place for the public domain. Set VITE_SITE_URL (for example https://stockr.ai) in Vercel; everything below follows it. See DOMAIN.md.
const SITE=(()=>{const c=(typeof window!=='undefined'&&window.STOCKR_CONFIG)||{};const u=/^https?:\/\//.test(c.siteUrl||'')?c.siteUrl.replace(/\/+$/,''):'';const domain=u?u.replace(/^https?:\/\//,''):'stockr.ai';return {url:u||'https://'+domain,domain,mail:n=>n+'@'+domain.replace(/^www\./,'')}})();
const Ctx=createContext(null);const useS=()=>useContext(Ctx);
export {Ctx, SITE, useS};
