import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
// Real accounts (Supabase) when STOCKR_CONFIG has a URL and anon key; otherwise the demo (code 123456, nothing stored).
const CFG=(typeof window!=='undefined'&&window.STOCKR_CONFIG)||{};
const SB=(/^https?:/.test(CFG.supabaseUrl||'')&&/^[\w.-]{20,}$/.test(CFG.supabaseAnonKey||'')&&typeof window!=='undefined'&&window.supabase)?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const blankMe=()=>({socials:{},streak:0,best:0,points:0,name:'',handle:'',hue:2,pub:true,bio:'',sid:String(100000+Math.floor(Math.random()*900000)),rank:0});
const rowToMe=(r,u)=>({...blankMe(),name:(r&&r.name)||(u&&u.user_metadata&&(u.user_metadata.full_name||u.user_metadata.name))||'',handle:(r&&r.handle)||'',bio:(r&&r.bio)||'',hue:r&&r.hue!=null?r.hue:2,pub:r?r.pub!==false:true,sid:(r&&r.sid)||blankMe().sid,email:(u&&u.email)||'',socials:{linkedin:(r&&r.linkedin)||'',x:(r&&r.x_handle)||'',telegram:(r&&r.telegram)||'',discord:(r&&r.discord)||''},streak:(r&&r.streak)||0,best:(r&&r.best_streak)||0,points:(r&&r.points)||0});
const AUTH={
  live:!!SB,
  // Email a 6-digit code. login=true only allows existing accounts.
  async sendCode(email,login){
    if(!SB)return {ok:true};
    const {error}=await SB.auth.signInWithOtp({email,options:{shouldCreateUser:!login}});
    if(!error)return {ok:true};
    const m=error.message||'';
    return {ok:false,error:/not allowed|not found|signups/i.test(m)?'No account found for that email. Create an account instead.':/rate|seconds|too many|limit/i.test(m)?'Too many requests. Wait a minute and try again.':'We could not send the code. Check the email and try again.'}},
  // Verify the code. Demo mode accepts 123456 only.
  async verify(email,code){
    if(!SB)return code==='123456'?{ok:true}:{ok:false,error:'wrong'};
    const {error}=await SB.auth.verifyOtp({email,token:code,type:'email'});
    if(!error)return {ok:true};
    return {ok:false,error:/rate|too many/i.test(error.message||'')?'rate':'wrong'}},  // Supabase reports wrong and expired codes with the same message
  async google(){const {error}=await SB.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});return {ok:!error}},
  async session(){if(!SB)return null;const {data}=await SB.auth.getSession();return data.session},
  async profile(){const ss=await AUTH.session();if(!ss)return null;const {data}=await SB.from('profiles').select('*').eq('id',ss.user.id).maybeSingle();return data},
  // Save profile fields. me = {name,handle,bio,hue,pub} (or null), extra = any other columns.
  async save(me,extra){
    if(!SB)return {ok:true};const ss=await AUTH.session();if(!ss)return {ok:false,error:'Your session expired. Log in again.'};
    const row={...(me?{name:(me.name||'').trim(),handle:me.handle||null,bio:me.bio||'',hue:me.hue==null?2:me.hue,pub:me.pub!==false}:{}),...(extra||{})};
    const {error}=await SB.from('profiles').update(row).eq('id',ss.user.id);
    if(!error)return {ok:true};
    return {ok:false,error:error.code==='23505'?'That username was just taken. Pick another.':'We could not save your profile. Try again.'}},
  async touchStreak(){if(!SB)return null;const {data,error}=await SB.rpc('touch_streak');if(error||!data||!data[0])return null;return {streak:data[0].streak,best:data[0].best_streak}},
  async submitAd(row){if(!SB)return {ok:true};const ss=await AUTH.session();if(!ss)return {ok:false,error:'Log in to send an advertising request.'};const {error}=await SB.from('ad_requests').insert({...row,user_id:ss.user.id});return error?{ok:false,error:error.code==='23514'?'One of the fields is not valid. Check them and try again.':'We could not send your request. Try again.'}:{ok:true}},
  async handleFree(h){if(!SB)return null;const {data,error}=await SB.rpc('handle_available',{h});return error?null:!!data},
  async signOut(){if(SB)await SB.auth.signOut()},
  onSignedOut(cb){if(!SB)return ()=>{};const {data}=SB.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')cb()});return ()=>data.subscription.unsubscribe()}
};
export {AUTH, CFG, SB, blankMe, rowToMe};
