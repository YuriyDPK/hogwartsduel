import {spells} from '../shared/spells.js'
const key='duelLearnedSpellsV1'
export function loadLearned(){
  try{const data=JSON.parse(localStorage.getItem(key)||'[]');return new Set(Array.isArray(data)?data.filter(id=>Number.isInteger(id)&&id>=0&&id<spells.length):[])}catch{return new Set()}
}
export function saveLearned(ids){
  try{localStorage.setItem(key,JSON.stringify([...ids]))}catch{return false}
  return true
}

// A completed basic course unlocks the full book, including for returning players.
export const basics=[0,2,5,10,19]
export function trainingComplete(ids=loadLearned()){
  return basics.every(id=>ids.has(id))
}
