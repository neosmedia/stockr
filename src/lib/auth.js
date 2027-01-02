import React from 'react';
import {errMsg} from './helpers';
// Real accounts (Supabase) when STOCKER_CONFIG has a URL and anon key; otherwise the demo (code 123456, nothing stored).
const CFG=(typeof window!=='undefined'&&window.STOCKER_CONFIG)||{};
const SB=(/^https?:/.test(CFG.supabaseUrl||'')&&/^[\w.-]{20,}$/.test(CFG.supabaseAnonKey||'')&&typeof window!=='undefined'&&window.supabase)?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
// Shape of the signed-in user. rowToMe maps a Supabase `profiles` row onto it; blankMe is the demo/new-user default.
const DEMO_ME='stocker.demo.me';const loadDemoMe=()=>{try{const j=JSON.parse(localStorage.getItem(DEMO_ME)||'null');return j&&j.handle?j:null}catch(e){return null}};const saveDemoMe=m=>{try{localStorage.setItem(DEMO_ME,JSON.stringify(m))}catch(e){}};const clearDemoMe=()=>{try{localStorage.removeItem(DEMO_ME)}catch(e){}};
const blankMe=()=>({socials:{},streak:0,best:0,name:'',handle:'',hue:2,pub:true,bio:'',sid:String(1+Math.floor(Math.random()*60)).padStart(6,'0'),rank:0});
const ssoPhoto=u=>{const m=u&&u.user_metadata||{};return m.avatar_url||m.picture||''};
const rowToMe=(r,u)=>({...blankMe(),photo:r&&r.avatar_url!=null?r.avatar_url:ssoPhoto(u),sso:ssoPhoto(u),name:(r&&r.name)||(u&&u.user_metadata&&(u.user_metadata.full_name||u.user_metadata.name))||'',handle:(r&&r.handle)||'',bio:(r&&r.bio)||'',hue:r&&r.hue!=null?r.hue:2,pub:r?r.pub!==false:true,sid:(r&&r.sid)||blankMe().sid,ref:(r&&r.referral_code)||'',credits:(r&&r.copy_credits)||0,premUntil:(r&&r.premium_until)||null,since:(r&&r.created_at)||null,email:(u&&u.email)||'',socials:{linkedin:(r&&r.linkedin)||'',x:(r&&r.x_handle)||'',telegram:(r&&r.telegram)||'',discord:(r&&r.discord)||''},streak:(r&&r.streak)||0,best:(r&&r.best_streak)||0});
// AUTH: the only place that talks to Supabase (auth, profiles, streaks, ad requests, billing). Every method has a demo-mode fallback so the prototype runs with no keys.
const AUTH={
  live:!!SB,
  // Email a 6-digit code. login=true only allows existing accounts.
  async sendCode(email,login,token){
    if(!SB)return {ok:true};
    const {error}=await SB.auth.signInWithOtp({email,options:{shouldCreateUser:!login,emailRedirectTo:location.origin+location.pathname,...(token&&!String(token).startsWith('demo-')?{captchaToken:token}:{})}});
    if(!error)return {ok:true};
    const m=error.message||'';
    return {ok:false,error:/not allowed|not found|signups/i.test(m)?'No account found for that email. Create an account instead.':/rate|seconds|too many|limit/i.test(m)?'Too many requests. Wait a minute and try again.':'We could not send the code. Check the email and try again.'}},
  // Verify the code. Demo mode accepts 123456 only.
  async verify(email,code){
    if(!SB)return code==='123456'?{ok:true}:{ok:false,error:'wrong'};
    const {error}=await SB.auth.verifyOtp({email,token:code,type:'email'});
    if(!error)return {ok:true};
    return {ok:false,error:/rate|too many/i.test(error.message||'')?'rate':'wrong'}},  // Supabase reports wrong and expired codes with the same message
  async oauth(provider){const {error}=await SB.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+location.pathname}});return {ok:!error}},
  google(){return AUTH.oauth('google')},
  github(){return AUTH.oauth('github')},
  async session(){if(!SB)return null;const {data}=await SB.auth.getSession();return data.session},
  async profile(){const ss=await AUTH.session();if(!ss)return null;const {data}=await SB.from('profiles').select('*').eq('id',ss.user.id).maybeSingle();return data},
  // Save profile fields. me = {name,handle,bio,hue,pub} (or null), extra = any other columns.
  async save(me,extra){
    if(!SB)return {ok:true};const ss=await AUTH.session();if(!ss)return {ok:false,error:'Your session expired. Log in again.'};
    const row={...(me?{name:(me.name||'').trim(),handle:me.handle||null,bio:me.bio||'',hue:me.hue==null?2:me.hue,pub:me.pub!==false,...(me.photo!==undefined?{avatar_url:me.photo||''}:{})}:{}),...(extra||{})};
    const {error}=await SB.from('profiles').update(row).eq('id',ss.user.id);
    if(!error)return {ok:true};
    return {ok:false,error:error.code==='23505'?'That username was just taken. Pick another.':'We could not save your profile. Try again.'}},
  async touchStreak(){if(!SB)return null;const d=new Date(),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');   // the person's own calendar day, so the streak follows their midnight and not UTC
    const {data,error}=await SB.rpc('touch_streak',{local_day:day});if(error||!data||!data[0])return null;return {streak:data[0].streak,best:data[0].best_streak}},
  // Contact form: open to visitors who are not signed in. The table only accepts inserts (see supabase/contact.sql); you read the messages in the daily summary email or the dashboard.
  async submitContact(row){if(!SB)return {ok:true};const {error}=await SB.from('contact_messages').insert(row);return error?{ok:false,error:error.code==='23514'?'One of the fields is not valid. Check them and try again.':error.code==='P0001'?'You have sent several messages. Try again later.':'We could not send your message. Try again.'}:{ok:true}},
  async submitAd(row){if(!SB)return {ok:true};const ss=await AUTH.session();if(!ss)return {ok:false,error:'Log in to send an advertising request.'};const {error}=await SB.from('ad_requests').insert({...row,user_id:ss.user.id});return error?{ok:false,error:error.code==='23514'?'One of the fields is not valid. Check them and try again.':'We could not send your request. Try again.'}:{ok:true}},
  async publicProfile(h){if(!SB)return null;const {data,error}=await SB.rpc('public_profile',{h});return error||!data||!data[0]?null:data[0]},   // safe public fields only, readable without signing in
  // ---- Referrals: each profile has a short code. A link like /r/k7m2xq stores the code in the browser; after sign-up the app asks the database to record it once.
  async claimReferral(){let c=null;try{c=localStorage.getItem('stocker.ref')}catch(e){}if(!SB||!c)return;const {error}=await SB.rpc('claim_referral',{code:c});if(!error){try{localStorage.removeItem('stocker.ref')}catch(e){}}},
  async useCopyCredit(){if(!SB)return true;const {data,error}=await SB.rpc('use_copy_credit');return !error&&!!data},
  async myFlags(){if(!SB)return null;const {data,error}=await SB.rpc('my_flags');return error?null:data},
  async callRpc(fn,args){if(!SB)return {ok:true};try{const {data,error}=await SB.rpc(fn,args||{});return error?{ok:false,error:(m=>m==='Something went wrong. Try again.'?m+' ['+String(error.message||error.code||'').slice(0,110)+']':m)(errMsg(error.message)),raw:error.message}:{ok:true,data}}catch(e){return {ok:false,error:errMsg(e),raw:String(e&&e.message||e)}}},
  // ---- Saved lists: watchlist, favourites, follows, likes and call votes. Signed-in people only; demo mode keeps them in memory.
  async myLists(){if(!SB)return null;const {data,error}=await SB.rpc('my_lists');return error?null:data},
  async saveSym(sym,watched,fav){if(!SB)return;const ss=await AUTH.session();if(!ss)return;
    if(!watched&&!fav)await SB.from('watchlist').delete().eq('user_id',ss.user.id).eq('sym',sym);
    else await SB.from('watchlist').upsert({user_id:ss.user.id,sym,watched,fav},{onConflict:'user_id,sym'})},
  async joinChallenge(){if(!SB)return null;const {error}=await SB.rpc('join_challenge');return !error},
  async myReferrals(){if(!SB)return null;const {data,error}=await SB.rpc('my_referrals');return error?null:(data||[])},
  async handleFree(h){if(!SB)return null;const {data,error}=await SB.rpc('handle_available',{h});return error?null:!!data},
  // ---- Billing (Stripe) ----------------------------------------------------------------------------------
  // The browser never sees a Stripe secret key. It only asks a Supabase Edge Function for a hosted Checkout or
  // Customer Portal URL and redirects there. Stripe then calls the stripe-webhook function, which is the only
  // thing that writes the `subscriptions` table. The app reads that table to decide who is Premium.
  // Demo mode (no Supabase keys): no payment, Premium is a local toggle.
  async subscription(){if(!SB)return {active:false};const {data}=await SB.from('subscriptions').select('status,plan,trial_end,current_period_end,cancel_at_period_end').maybeSingle();
    const ss=await AUTH.session();let until=null;if(ss){const r=await SB.from('profiles').select('premium_until').eq('id',ss.user.id).maybeSingle();until=r.data&&r.data.premium_until||null}   // Premium days earned from referrals
    const paid=!!data&&['trialing','active'].includes(data.status),bonus=!!until&&new Date(until)>new Date();
    return {active:paid||bonus,paid,bonus,until,...(data||{})}},
  async checkout(tier){if(!SB)return {demo:true};const {data,error}=await SB.functions.invoke('create-checkout-session',{body:{plan:tier}});return error||!data||!data.url?{error:'Could not start checkout. Try again.'}:{url:data.url}},   // tier: 'monthly' | 'annual'
  async adCheckout(meta){if(!SB)return {demo:true};const {data,error}=await SB.functions.invoke('create-ad-checkout',{body:meta});return error||!data||!data.url?{error:'Could not start checkout. Try again.'}:{url:data.url}},   // one-off $19.95
  // Agent (live): asks the agent-chat Edge Function, which calls the Anthropic API with the key kept on the server.
  async support(body){if(!SB)return null;const {data,error}=await SB.functions.invoke('support-chat',{body});return error||!data||!data.text?null:{text:String(data.text),ticket:data.ticket||null}},
  async agent(body){if(!SB)return null;const {data,error}=await SB.functions.invoke('agent-chat',{body});return error||!data||!data.text?null:{text:String(data.text)}},
  async portal(){if(!SB)return {demo:true};const {data,error}=await SB.functions.invoke('create-portal-session');return error||!data||!data.url?{error:'Could not open billing.'}:{url:data.url}},
  async signOut(){if(SB)await SB.auth.signOut()},
  onSignedIn(cb){if(!SB)return ()=>{};const {data}=SB.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_IN')cb()});return ()=>data.subscription.unsubscribe()},
  onSignedOut(cb){if(!SB)return ()=>{};const {data}=SB.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')cb()});return ()=>data.subscription.unsubscribe()}
};
export {AUTH, CFG, DEMO_ME, SB, blankMe, clearDemoMe, loadDemoMe, rowToMe, saveDemoMe, ssoPhoto};
