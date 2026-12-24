export const GALA_DELIVERY_ORDER=['F5','F6','F8','F11','penales','libres','corners','ultimo','cabeza','marca','salida','creacion','definicion','arquero','capitan','motivador','pj','play','goal','coach','keeper','assists','goals','young','gold'];
// Explicitly authorized recording account: Sebas, shirt 97, verified roster ID p4.
export const DEFAULT_GALA_RECORDING_ACCESS={playerId:'p4',year:2026,awardKeys:[...GALA_DELIVERY_ORDER]};
export function recordingGrant(data,session){
 if(session?.role!=='player'||!session.playerId)return null;
 if(data.galaMemberRelease!==false)return {playerId:session.playerId,year:2026,awardKeys:[...GALA_DELIVERY_ORDER],audience:'members'};
 const access=data.galaRecordingAccess===undefined?DEFAULT_GALA_RECORDING_ACCESS:data.galaRecordingAccess;
 if(session?.role!=='player'||!session.playerId||access?.playerId!==session.playerId||access.year!==2026||!Array.isArray(access.awardKeys))return null;
 const awardKeys=GALA_DELIVERY_ORDER.filter(key=>access.awardKeys.includes(key));
 return awardKeys.length?{playerId:session.playerId,year:2026,awardKeys}:null;
}
export function canPresentGala(data,user,year=2026){
 if(user?.role==='admin')return true;
 const grant=data?.galaPresenterAccess;
 return !!grant&&user?.role==='player'&&!!user.id&&grant.playerId===user.id&&grant.year===Number(year)&&Array.isArray(grant.awardKeys)&&grant.awardKeys.length>0;
}
