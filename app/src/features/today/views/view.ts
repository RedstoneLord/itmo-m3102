import type { HogGear } from '../../../components/hedgehog/GameHogLane';
import type { RGB } from '../sceneLight';

/** Гряда вида: высоты над низом рисунка через каждые STEP px (LAND в lib/landscape.ts), та же линия для SVG и силуэты на ней */
export interface Layer {
  heights: number[];
  ridge: string;
  trees: string;
}

/** Вид сцены главной: что стоит между небом и страницей. Небо, свет, снег и фонарь у всех общие (sceneShader.ts) */
export interface SceneView {
  /** Высота горизонта, px рисунка: от неё встают солнце и луна */
  horizon: number;
  /** Четыре линии от дальней к ближней; по последней гуляет ёжик, ниже неё начинается страница */
  layers(seed: string): Layer[];
  /** Панорама города: во сколько раз крупнее рисунка и на какой высоте её набережная (far — дальняя гряда под городом) */
  city?: { zoom: number; base(far: number[]): number };
  /** Свой рисунок вида — текстура uArt: полосы высотой height друг над другом, strips штук; ширина повторяется */
  art?: { width: number; height: number; strips: number; draw(snowy: boolean): HTMLCanvasElement };
  /** Своё небо — GLSL `vec3 backdrop(vec2 p)`: в космосе и под водой нет ни зари, ни сияния */
  backdrop?: string;
  /** Северного сияния не видно: небо в дыму или нарисовано плоско */
  noAurora?: true;
  /** Своё небо, но днём синее: под словами темнеет в синеву, а не в серое */
  blue?: true;
  /** Своя земля: не меняется по временам года, и снега на ней не бывает */
  ground?: RGB;
  /** Дорога светила на широком экране, доли половины содержания: солнце — от и до, луна — где стоит. Без неё — от середины до края */
  orbit?: { sun: [number, number]; moon: number };
  /** Последний штрих — GLSL `vec3 finish(vec3 c,vec2 p)`: строки экрана, палитра */
  finish?: string;
  /** Картинка из клеток такого размера, px рисунка */
  cell?: number;
  /** Снаряжение ёжика и что лежит у него на пути */
  gear?: HogGear;
  /** Четыре числа для GLSL (uSpot): место, которое у каждого дня своё */
  spot?(seed: string): [number, number, number, number];
  /** Просвет под ближней грядой в рисунке без видеокарты: середина, через сколько повторяется, полширины и верх */
  arch?(seed: string): { at: number; step: number; half: number; top: number };
  /** GLSL: brim, hole, distant и soil (sceneShader.ts) */
  glsl: string;
}
