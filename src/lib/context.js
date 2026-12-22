import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
const Ctx=createContext(null);const useS=()=>useContext(Ctx);
export {Ctx, useS};
