import { describe, expect, it } from 'vitest';
import { parseCanvas } from './Canvas';
import { parseGraph } from './Graph';
import { niceStep, parsePlot } from './Plot';
import { splitLines, takeOptions } from './parse';
import { wrapLabel } from './TreeArrayChart';
import { parseArray, parseChart, parseTree } from './TreeArrayChart';

describe('диаграммы DSL группы', () => {
  it('опции линии', () => {
    expect(takeOptions('y = 4*x {color: red, dashed, label: "c·g(n) = 4n"}')).toEqual({
      rest: 'y = 4*x',
      options: { color: 'red', dashed: true, label: 'c·g(n) = 4n' },
    });
  });

  it('plot: оси, функции, параметрика, точки, области', () => {
    const model = parsePlot(
      splitLines(
        'title: Пример\nx: -2.6..2.6 y: -1.5..1.5 grid\ny = x^2 {color: blue}\n(cos(t), sin(t)) t: 0..6.2832\npoint (1, 0) "k = 0"\narea between y=1 and y=0 from 0 to 1\nx = 1 {dashed}',
        'plot',
      ),
    );
    expect(model.x).toEqual([-2.6, 2.6]);
    expect(model.grid).toBe(true);
    expect(model.items.map((item) => item.kind)).toEqual(['function', 'parametric', 'point', 'area', 'vline']);
  });

  it('plot: цвет и подпись принимают касательная, точка и область — как у движка группы', () => {
    const model = parsePlot(
      splitLines(
        'tangent y = x^2/2 + 0.5 at 1.5 {color: red, label: "Касательная"}\npoint (1, 1) "M" {color: blue}\narea y = x from 0 to 1 {color: green}\ntangent y = x at 0',
        'plot',
      ),
    );
    expect(model.items[0]).toMatchObject({ kind: 'tangent', at: 1.5, color: 'var(--d-red)', options: { label: 'Касательная', dashed: true } });
    expect(model.items[1]).toMatchObject({ kind: 'point', label: 'M' });
    expect(model.items[2]!.kind).toBe('area');
    expect(model.items[3]).toMatchObject({ color: 'var(--d-gray)' });
  });

  it('graph: цвета и пунктир {…}, петля, force — как на сайте группы', () => {
    const model = parseGraph(
      splitLines('graph directed\nlayout: force\nA "Старт" {color: red}\nA -> B : 5 {color: blue, dashed}\nB -> B\nB -- C', 'graph'),
      'graph',
    );
    expect(model.nodes.find((node) => node.id === 'A')).toMatchObject({ label: 'Старт', color: 'var(--d-red)' });
    expect(model.edges[0]).toMatchObject({ from: 'A', to: 'B', label: '5', color: 'var(--d-blue)', dashed: true });
    expect(model.edges[1]).toMatchObject({ from: 'B', to: 'B' });
    // force разводит вершины, а не оставляет их в одной точке
    const [a, b] = [model.nodes[0]!, model.nodes[1]!];
    expect(Math.hypot(a.x! - b.x!, a.y! - b.y!)).toBeGreaterThan(40);
  });

  it('шаг делений «красивый»', () => {
    expect(niceStep(800)).toBe(100);
    expect(niceStep(600000)).toBe(100000);
    expect(niceStep(3)).toBe(0.5);
    // Шкала столбчатой диаграммы «Баллы» (до 91): деления 0, 20, … 100, а не 45.5 и 91
    expect(niceStep(91, 4)).toBe(20);
  });

  it('diagram: узлы с формой и ручными координатами, рёбра с подписями', () => {
    const model = parseGraph(splitLines('A: round "Вход: массив" @ 80, 40\nB: diamond "x?"\nA -> B : Да', 'diagram'), 'diagram');
    expect(model.nodes.map((node) => `${node.id}:${node.shape}:${node.label}`)).toEqual(['A:round:Вход: массив', 'B:diamond:x?']);
    expect(model.nodes[0]!.x).toBe(80);
    expect(model.edges[0]).toEqual({ from: 'A', to: 'B', label: 'Да', directed: true });
    expect(model.nodes[1]!.y).toBeDefined();
  });

  it('diagram: форма note (лист с уголком) разбирается, как у движка группы', () => {
    const model = parseGraph(splitLines('title: Цикл\nP: box "План"\nV: note "Версия N"\nP -> V\nV -> P : Следующий цикл', 'diagram'), 'diagram');
    expect(model.nodes.map((node) => `${node.id}:${node.shape}`)).toEqual(['P:box', 'V:note']);
    expect(model.edges).toHaveLength(2);
  });

  it('diagram: цепочка A -> B -> C и стрелка --> дают отдельные рёбра, а не узел с именем «B -> C»', () => {
    const model = parseGraph(splitLines('A: box "A"\nB: box "B"\nC: box "C"\nA -> B -> C : шаг\nC --> A', 'diagram'), 'diagram');
    expect(model.nodes.map((node) => node.id)).toEqual(['A', 'B', 'C']);
    expect(model.edges.map((edge) => `${edge.from}>${edge.to}${edge.label ? ':' + edge.label : ''}${edge.directed ? '' : '(--)'}`)).toEqual([
      'A>B:шаг',
      'B>C:шаг',
      'C>A',
    ]);
  });

  it('graph: неориентированные рёбра и ручная раскладка', () => {
    const model = parseGraph(splitLines('layout: manual\nn1 "1" @ 320, 300\nn2 "2"\nn2 @ 320, 220\nn1 -- n2', 'graph'), 'graph');
    expect(model.edges[0]!.directed).toBe(false);
    expect(model.nodes.find((node) => node.id === 'n2')).toMatchObject({ label: '2', x: 320, y: 220 });
  });

  it('tree по отступам', () => {
    const tree = parseTree(splitLines('СЛАУ\n  Совместная\n    Определённая\n  Несовместная', 'tree'));
    expect(tree.label).toBe('СЛАУ');
    expect(tree.children.map((child) => child.children.length)).toEqual([1, 0]);
  });

  it('array: значения, подсветка, код не выполняется', () => {
    const source = 'title: Маска\n["H","e"," "] highlight: 0,1\ncode:\nswap(a, 0, 1);';
    const model = parseArray(splitLines(source, 'array'), source);
    expect(model.values).toEqual(['H', 'e', ' ']);
    expect([...model.highlight]).toEqual([0, 1]);
    expect(model.code).toBe('swap(a, 0, 1);');
  });

  it('chart: оба формата строк', () => {
    expect(parseChart(splitLines('chart bar\nseries: Тест | Экзамен\nДМ | 78 | 91', 'chart')).rows).toEqual([{ label: 'ДМ', values: [78, 91] }]);
    const powers = parseChart(splitLines('x: n = 1..3\nseries: Число\nn=1: 2\nn=2: 4', 'chart'));
    expect(powers.rows).toEqual([
      { label: 'n=1', values: [2] },
      { label: 'n=2', values: [4] },
    ]);
  });
});

describe('canvas — холст с фигурами', () => {
  it('фигуры, цвет, группы со сдвигом, ошибки', () => {
    const model = parseCanvas(
      splitLines(
        'canvas 400x200\nrect 20 20 120 60 "Вход" fill=#eef\ngroup 10 5\ncircle 260 50 r=30 "q0"\nendgroup\narrow 140 50 -> 220 50',
        'canvas',
      ),
    );
    expect([model.width, model.height]).toEqual([400, 200]);
    expect(model.shapes.map((shape) => shape.type)).toEqual(['rect', 'circle', 'arrow']);
    expect(model.shapes[0]).toMatchObject({ label: 'Вход', color: '#eef' });
    expect(model.shapes[1]).toMatchObject({ dx: 10, dy: 5 });
    expect(() => parseCanvas(splitLines('canvas\nstar 1 2', 'canvas'))).toThrow('неизвестная фигура');
    expect(() => parseCanvas(splitLines('canvas\ngroup 1 1\nrect 0 0 1 1', 'canvas'))).toThrow('Не закрыта группа');
  });
});

describe('подписи столбцов диаграммы', () => {
  it('длинная подпись переносится по словам в ширину столбца, не больше трёх строк', () => {
    expect(wrapLabel('Тесты', 110)).toEqual(['Тесты']);
    expect(wrapLabel('Командный коллоквиум', 110)).toEqual(['Командный', 'коллоквиум']);
    const lines = wrapLabel('очень длинная подпись из многих слов подряд для столбца', 70);
    expect(lines).toHaveLength(3);
    expect(lines[2]!.endsWith('…')).toBe(true);
  });
});
