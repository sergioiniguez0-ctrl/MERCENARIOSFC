import {annualWinners,galaResultsVisible} from './yearEnd.js';

// The ceremony follows the same server-projected visibility as every results view.
export function ceremonyAward(data,key,year=2026){
 if(!data||!galaResultsVisible(data)||data.awardsResultsHidden===true)return null;
 return annualWinners(data,year).find(a=>a.key===key)||null;
}
