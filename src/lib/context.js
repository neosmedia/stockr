import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
export const Ctx=createContext(null);const useS=()=>useContext(Ctx);
