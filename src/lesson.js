import { input, newMatch, cast, step } from "../shared/duel.js";
import { spells } from "../shared/spells.js";
import {
  basics,
  loadLearned,
  saveLearned,
  trainingComplete,
} from "./spell-progress.js";

export const introduction = [
  { clip: "lesson-start", text: "Итак, начнём наше обучение.", seconds: 4.65 },
  {
    clip: "lesson-wands",
    text: "Возьмите ваши палочки и откройте тетради для записи.",
    seconds: 4.88,
  },
];
const exercises = {
  0: {
    clip: "lesson-disarm",
    seconds: 10.42,
    text: "Начнём с обезоруживания.",
    nextText: "Посмотрим, сумеете ли вы выбить палочку из моей руки.",
    changeAt: 3.85,
    task: "Попадите в Снейпа",
    event: "hit",
  },
  2: {
    clip: "lesson-protego",
    seconds: 7.915,
    text: "Не всякую дуэль выигрывают атакой. Поднимите Щит - Протего.",
    task: "Создайте щит",
    event: "cast",
  },
  5: {
    clip: "lesson-episkey",
    seconds: 8.333,
    text: "У вас осталось мало сил. Восстановите здоровье и следите за зелёной полоской.",
    task: "Вылечите себя",
    event: "cast",
  },
  10: {
    clip: "lesson-reducto",
    seconds: 6.531,
    text: "Теперь я подниму щит. Разбейте его, как только он появится.",
    task: "Разбейте щит Снейпа",
    event: "break",
  },
  19: {
    clip: "lesson-leviosa",
    seconds: 7.73,
    text: "Поднимите камень и направьте его в меня.",
    nextText: "Ударение на «о» в слове «Левиоса».",
    changeAt: 3.55,
    task: "Попадите камнем в Снейпа",
    event: "hit",
  },
};
export const farewell =
  "Пять заклинаний. Для первого занятия вполне сносно. Теперь можете испытать себя в дуэли.";

export class Lesson {
  constructor(hero, effect, notice, explore = false) {
    this.room = { mode: explore ? "explore" : "lesson", players: [{ hero }] };
    this.match = newMatch(explore ? 1 : 2);
    this.explore = explore;
    this.match.wait = 0;
    this.effect = effect;
    this.notice = notice;
    this.inputs = this.match.players.map((p) => input({ yaw: p.yaw }));
    this.learned = loadLearned();
    this.completedBefore = trainingComplete(this.learned);
    this.elapsed = 0;
    this.finished = false;
    if (!explore) {
      this.room.players.push({ hero: "snape" });
      this.begin(this.nextIndex(-1));
    }
  }
  nextIndex(after) {
    return basics.findIndex(
      (id, i) => i > after && (this.completedBefore || !this.learned.has(id)),
    );
  }
  begin(index) {
    this.index = index;
    this.count = 0;
    this.shieldDelay = 0;
    const [p, dummy] = this.match.players;
    p.cd[this.current] = 0;
    if (this.current === 5) p.hp = 100 - 3 * 22;
    dummy.shield = this.current === 10 ? 4 : 0;
  }
  get current() {
    return basics[this.index];
  }
  get exercise() {
    return exercises[this.current];
  }
  focus(battle) {
    if (this.explore) return;
    const [a, b] = this.match.players;
    battle.yaw = Math.atan2(b.x - a.x, a.z - b.z);
    battle.pitch = 0;
    battle.send(true);
  }
  emit(event, data) {
    if (event === "control") {
      const c = input(data);
      c.mount = this.explore && (c.mount || this.inputs[0].mount);
      c.jump ||= this.inputs[0].jump;
      c.dodge ||= this.inputs[0].dodge;
      this.inputs[0] = c;
    } else if (event === "cast") {
      if (!this.explore && data !== this.current) {
        this.notice("Сейчас изучаем «" + spells[this.current].name + "»");
        return;
      }
      if (this.explore && !this.completedBefore && !this.learned.has(data)) {
        this.notice("Изучите это заклинание у профессора Снейпа");
        return;
      }
      if (!this.explore && this.shieldDelay > 0) {
        this.notice("Дождитесь щита Снейпа");
        return;
      }
      const p = this.match.players[0];
      p.yaw = this.inputs[0].yaw;
      p.pitch = this.inputs[0].pitch;
      const denied = cast(this.match, 0, data, this.notify);
      if (denied) this.notice(denied);
    }
  }
  notify = (event) => {
    this.effect(event);
    if (this.explore || this.finished || event.id !== this.current) return;
    const required = this.exercise.event;
    if (event.kind !== required || event.i !== (required === "cast" ? 0 : 1))
      return;
    this.count++;
    this.match.players[0].cd[this.current] = 0;
    if (this.count < 3) {
      if (required === "break") this.shieldDelay = 0.32;
      this.onProgress?.();
      return;
    }
    this.learned.add(this.current);
    if (!saveLearned(this.learned))
      this.notice("Прогресс не удалось сохранить в браузере");
    const next = this.nextIndex(this.index);
    if (next < 0) {
      this.finished = true;
      return;
    }
    this.begin(next);
    this.onProgress?.();
    this.onStep?.();
  };
  update(dt) {
    this.elapsed += dt;
    const dummy = this.match.players[1];
    while (this.elapsed >= 1 / 60) {
      this.match.total = 120;
      if (dummy && dummy.hp < 80) dummy.hp = 100;
      if (this.current === 10) {
        this.shieldDelay = Math.max(0, this.shieldDelay - 1 / 60);
        if (!this.shieldDelay) dummy.shield = 4;
      }
      step(this.match, this.inputs, 1 / 60, this.notify);
      this.elapsed -= 1 / 60;
    }
    return !this.explore && this.finished;
  }
}
