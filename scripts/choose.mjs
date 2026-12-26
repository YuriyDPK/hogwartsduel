import {heroes} from '../shared/spells.js'
import {basics} from '../src/spell-progress.js'

// Multiplayer and exploration checks start from a profile with the course completed.
export async function returningPlayer(page,url,id='harry'){
  await page.addInitScript(ids=>{
    if(!localStorage.duelLearnedSpellsV1)localStorage.duelLearnedSpellsV1=JSON.stringify(ids)
  },basics)
  await page.goto(url)
  await chooseHero(page,id)
}

export async function chooseHero(page,id){
  const portrait=page.locator('.select [data-act="'+id+'"]')
  if(!await portrait.count()){
    const back=page.locator('.change-house')
    if(await back.count())await back.click()
    await page.locator('[data-act="house-'+heroes[id].houseId+'"]').click()
  }
  await portrait.click()
  await page.waitForFunction(id=>document.querySelector('#view').dataset.hero===id,id)
}
