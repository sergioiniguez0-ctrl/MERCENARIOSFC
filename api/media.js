import {getApps,initializeApp,cert} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getStorage} from 'firebase-admin/storage';
import {createVideoHandler} from '../server/videoService.js';
let handler;
export default async function media(req,res){
 try{
  if(!handler){
   const app=getApps()[0]||initializeApp({credential:cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
   handler=createVideoHandler({db:getFirestore(app),bucket:process.env.CLUB_VIDEO_BUCKET?getStorage(app).bucket(process.env.CLUB_VIDEO_BUCKET):null});
  }
  return await handler(req,res);
 }catch{res.status(503).json({error:'El almacenamiento de videos todavía no está configurado.'});}
}
