let loading:Promise<void>|null=null;
export function loadGoogleMap(key:string):Promise<void>{
 if(typeof google!=='undefined'&&google.maps?.Map&&google.maps?.Data)return Promise.resolve();
 if(loading)return loading;
 loading=new Promise<void>((resolve,reject)=>{
  const callback='__bugaGoogleMapReady';
  const w=window as unknown as Record<string,unknown>;
  const script=document.createElement('script');
  let done=false;
  const previousFailure=w.gm_authFailure;
  const settle=(error?:Error)=>{
   if(done)return;done=true;window.clearTimeout(timeout);
   delete w[callback];
   if(previousFailure===undefined)delete w.gm_authFailure;else w.gm_authFailure=previousFailure;
   if(error){script.remove();reject(error);}else resolve();
  };
  const timeout=window.setTimeout(()=>settle(Error('Google Maps did not finish loading.')),20000);
  w[callback]=()=>settle();
  w.gm_authFailure=()=>settle(Error('Google Maps authorization failed. Check the browser key, billing and API restrictions.'));
  script.async=true;
  script.src='https://maps.googleapis.com/maps/api/js?'+new URLSearchParams({key,v:'weekly',loading:'async',callback}).toString();
  script.onerror=()=>settle(Error('Google Maps could not be loaded.'));
  document.head.appendChild(script);
 }).catch(error=>{loading=null;throw error;});
 return loading;
}
