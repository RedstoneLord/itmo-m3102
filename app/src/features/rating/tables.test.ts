import { describe, expect, it } from 'vitest';
import { M3102_STUDENTS } from '../../data/m3102';
import { average, letterOf, missing, nextLetter, parseCsv, placeOf, readTable, TABLES, toNumber } from './tables';

// Баллы выдуманные: настоящие в репозиторий не кладём
const [first, second] = M3102_STUDENTS as [(typeof M3102_STUDENTS)[0], (typeof M3102_STUDENTS)[0]];
const table = (id: string) => TABLES.find((item) => item.id === id)!;

const AISD = `ИСУ,ФИО,ЛР0 (база),"Т1
Интро",ЛР1 (sort),коллок 1 (командный),Лайвкодинг 1,Итого,Оценка
,max число баллов,0.00,5.00,6.00,10.00,8.00,100.00,
M3102,,,,,,,,
1,${first.name.replace('ё', 'е')},,"4,50",5.85,,2.5,63.4,FX
2,${second.name},,,6,9,,71,FX`;

const DM = `Discrete Math
Лектор,,,10,10,80,20,100
Group,ID,Name,HW 1,Test 1,All,Exam,Total
M3102,1,${first.name},5.2,0,24,,24`;

const OP = `,ФИО, github,-,+,D,12,1,-,+,D,12,2,Live,Лабы,Экзамен,Итог
1,${first.name},x,2,0,0,12,"11,04",,,,,0,"1,75","11,04",,"12,79"`;

describe('таблицы с баллами', () => {
  it('разбирает CSV с кавычками и переносами внутри ячеек', () => {
    expect(parseCsv('a,"б\nв","г""д"\r\n1,,2')).toEqual([
      ['a', 'б\nв', 'г"д'],
      ['1', '', '2'],
    ]);
    expect(['11,04', '9.5', '-', '?', ''].map(toNumber)).toEqual([11.04, 9.5, null, null, null]);
  });

  it('АиСД: столбцы без максимума пропускает, имя находит и без «ё»', () => {
    const [own, other] = readTable(table('aisd'), AISD);
    expect(own).toMatchObject({ login: first.github, total: 63.4 });
    expect(own!.groups.map(({ name, parts }) => [name, parts.map(({ name: part, got, max }) => [part, got, max])])).toEqual([
      ['Тесты', [['Тест 1, интро', 4.5, 5]]],
      ['Лабы', [['Лаба 1, sort', 5.85, 6]]],
      [
        'Коллоквиумы',
        [
          ['Коллоквиум 1, командный', null, 10],
          ['Лайвкодинг', 2.5, 8],
        ],
      ],
    ]);
    expect(missing(other!, 2).map(({ name }) => name)).toEqual(['Тест 1, интро', 'Лайвкодинг']);
  });

  it('дискретка и ОП: ноль — ещё не сдано', () => {
    const [dm] = readTable(table('dm'), DM);
    expect(dm!.total).toBe(24);
    expect(dm!.groups.flatMap(({ parts }) => parts.map(({ got }) => got))).toEqual([5.2, null]);
    const [op] = readTable(table('op'), OP);
    expect(op!.total).toBe(12.79);
    expect(op!.groups[0]!.parts.map(({ got, max }) => [got, max])).toEqual([
      [11.04, 12],
      [null, 12],
    ]);
  });

  it('таблицу переделали — понятная ошибка, а не чужие баллы', () => {
    expect(() => readTable(table('op'), 'a,b\n1,2')).toThrow('устроена иначе');
    expect(() => readTable(table('aisd'), AISD.replace(first.name.replace('ё', 'е'), 'Кто-то').replace(second.name, 'Другой'))).toThrow(
      'без нашей группы',
    );
  });

  it('оценка, следующая буква, среднее и места', () => {
    expect([59.9, 60, 74, 84, 95].map(letterOf)).toEqual([undefined, 'E', 'D', 'B', 'A']);
    expect(nextLetter(63)?.letter).toBe('D');
    expect(nextLetter(95)).toBeUndefined();
    const row = (login: string, total: number) => ({ login, total, groups: [] });
    const all = average([[row(first.github, 40), row(second.github, 50)], [row(first.github, 60)]]);
    expect(all.map(({ total }) => total)).toEqual([50, 50]);
    expect(placeOf(all, second.github)).toBe(1);
  });
});
