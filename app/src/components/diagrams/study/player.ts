import { geometryObjects, geometrySvg, parseGeometry, type Camera } from './geometry';
import { matrixSvg, parseMatrix } from './matrix';
import { escapeMarkup, type StudyLanguage } from './source';

export type StudyModel = ReturnType<typeof parseGeometry> | ReturnType<typeof parseMatrix>;
export const parseStudyDiagram = (lang: StudyLanguage, source: string): StudyModel =>
  lang === 'matrix' ? parseMatrix(source) : parseGeometry(source);

export function printStudySvg(model: StudyModel) {
  return model.kind === 'matrix' ? matrixSvg(model, model.printIndex) : geometrySvg(model, model.view, true);
}

const button = (action: string, text: string, label = text) =>
  `<button type="button" data-study-action="${action}" aria-label="${label}">${text}</button>`;

/** Сцена до первого нажатия: подпись для скринридера и рисунок */
export function studyStage(model: StudyModel) {
  return model.kind === 'geometry3d'
    ? { name: 'Поворот сцены стрелками, масштаб клавишами плюс и минус, сброс клавишей 0', image: geometrySvg(model, model.view, true, true) }
    : { name: 'Матрица', image: matrixSvg(model, 0, true) };
}

/** Схема классической версии. У приложения разметка своя (StudyDiagram.tsx), общие — сцена, data-атрибуты и mountStudyDiagram */
export function studyArt(model: StudyModel) {
  const geometry = model.kind === 'geometry3d';
  const { name, image } = studyStage(model);
  const matrixControls =
    model.kind === 'matrix' && model.frames.length > 1
      ? `<div class="study-controls" role="group" aria-label="Шаги матрицы">
           ${button('first', 'С начала')}${button('previous', 'Назад')}${button('next', 'Далее')}
           <label>Шаг <input type="range" min="0" max="${model.frames.length - 1}" value="0" data-study-step></label>
           <output data-study-status aria-live="polite"></output>
         </div>`
      : '';
  const geometryControls = geometry
    ? `<div class="study-controls" role="group" aria-label="Вид 3D-сцены">
         <div class="study-control-row">
           <div class="study-button-group">
             ${button('zoom-out', '−', 'Отдалить сцену')}${button('zoom-in', '+', 'Приблизить сцену')}
           </div>
           ${button('reset', '↺', 'Сбросить вид')}
           <details class="study-views">
             <summary>Вид сцены</summary>
             <div class="study-views-panel">
               <div class="study-button-group">
                 ${button('left', '↶', 'Повернуть влево')}${button('right', '↷', 'Повернуть вправо')}
                 ${button('up', '↑', 'Повернуть вверх')}${button('down', '↓', 'Повернуть вниз')}
               </div>
               <div class="study-button-group">
                 ${button('x', 'YZ', 'Вид вдоль оси x')}${button('y', 'XZ', 'Вид вдоль оси y')}${button('z', 'XY', 'Вид вдоль оси z')}
               </div>
               ${model.shapes.some((shape) => shape.type === 'plane') ? '<label><input type="checkbox" data-study-plane checked> Плоскость</label>' : ''}
             </div>
           </details>
         </div>
       </div>
       <details class="study-description">
         <summary>Координаты объектов</summary>
         <ul>${geometryObjects(model)
           .map(
             ({ name, description, color }) =>
               `<li><span class="study-object-dot" style="--study-object-color:var(--study-${color})" aria-hidden="true"></span><div><strong>${escapeMarkup(name)}</strong><span>${escapeMarkup(description)}</span></div></li>`,
           )
           .join('')}</ul>
       </details>`
    : '';
  return `<div class="study-diagram" data-study-kind="${model.kind}">
    <div class="study-live" data-pdf-hide>
      <div class="study-stage" data-study-stage tabindex="0" role="group" aria-label="${name}">${image}</div>
      ${geometryControls}${matrixControls}
    </div>
    <div class="study-print" data-export-frame>${printStudySvg(model)}</div>
  </div>`;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function mountStudyDiagram(root: HTMLElement, model: StudyModel) {
  const stage = root.querySelector<HTMLElement>('[data-study-stage]')!;
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const controls = root.querySelector<HTMLElement>('.study-controls, [data-study-controls]');

  if (model.kind === 'matrix') {
    let step = 0;
    const range = root.querySelector<HTMLInputElement>('[data-study-step]');
    const status = root.querySelector<HTMLOutputElement>('[data-study-status]');
    const count = root.querySelector<HTMLElement>('[data-study-count]');
    const last = model.frames.length - 1;
    const setStep = (value: number) => {
      step = clamp(value, 0, last);
      stage.innerHTML = matrixSvg(model, step, true);
      if (range) {
        range.value = String(step);
        // Заполненная часть линии у бегунка набора Ice
        range.style.setProperty('--ice-at', String(last ? step / last : 0));
      }
      if (count) count.textContent = `${step} из ${last}`;
      if (status) status.value = `${step} из ${last} · ${model.frames[step]!.description}`;
      for (const action of ['first', 'previous', 'next']) {
        const control = controls?.querySelector<HTMLButtonElement>(`[data-study-action="${action}"]`);
        control?.setAttribute('aria-disabled', String(action === 'next' ? step === last : step === 0));
      }
    };
    controls?.addEventListener(
      'click',
      (event) => {
        const target = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-study-action]');
        if (!target || target.getAttribute('aria-disabled') === 'true') return;
        setStep(target.dataset.studyAction === 'first' ? 0 : step + (target.dataset.studyAction === 'next' ? 1 : -1));
      },
      options,
    );
    range?.addEventListener('input', () => setStep(Number(range.value)), options);
    setStep(0);
  } else {
    let camera = { ...model.view };
    let pointer: { id: number; x: number; y: number; from: Camera } | undefined;
    const plane = root.querySelector<HTMLInputElement>('[data-study-plane]');
    const draw = () => {
      stage.innerHTML = geometrySvg(model, camera, plane?.checked ?? false, true);
    };
    const rotate = (x: number, y: number) => {
      camera.yaw = (camera.yaw + x) % 360;
      camera.pitch = clamp(camera.pitch + y, -90, 90);
    };
    const zoom = (factor: number) => {
      camera.zoom = clamp(camera.zoom * factor, 0.45, 4);
    };
    const act = (action: string) => {
      switch (action) {
        case 'left':
          rotate(-15, 0);
          break;
        case 'right':
          rotate(15, 0);
          break;
        case 'up':
          rotate(0, 15);
          break;
        case 'down':
          rotate(0, -15);
          break;
        case 'zoom-in':
          zoom(1.18);
          break;
        case 'zoom-out':
          zoom(1 / 1.18);
          break;
        case 'x':
          camera = { ...camera, yaw: 90, pitch: 0 };
          break;
        case 'y':
          camera = { ...camera, yaw: 0, pitch: 0 };
          break;
        case 'z':
          camera = { ...camera, yaw: 0, pitch: 90 };
          break;
        case 'reset':
          camera = { ...model.view };
          if (plane) plane.checked = true;
          break;
        default:
          return;
      }
      draw();
    };
    controls?.addEventListener(
      'click',
      (event) => {
        const target = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-study-action]');
        if (target) act(target.dataset.studyAction!);
      },
      options,
    );
    plane?.addEventListener('change', draw, options);
    stage.addEventListener(
      'keydown',
      (event) => {
        const actions: Record<string, string> = {
          ArrowLeft: 'left',
          ArrowRight: 'right',
          ArrowUp: 'up',
          ArrowDown: 'down',
          '+': 'zoom-in',
          '-': 'zoom-out',
          '0': 'reset',
        };
        if (!Object.hasOwn(actions, event.key)) return;
        event.preventDefault();
        act(actions[event.key]!);
      },
      options,
    );
    stage.addEventListener(
      'pointerdown',
      (event) => {
        if (pointer || event.button !== 0) return;
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, from: { ...camera } };
        stage.setPointerCapture(event.pointerId);
      },
      options,
    );
    stage.addEventListener(
      'pointermove',
      (event) => {
        if (!pointer || pointer.id !== event.pointerId) return;
        rotate((event.clientX - pointer.x) * 0.55, (event.clientY - pointer.y) * 0.55);
        pointer = { ...pointer, x: event.clientX, y: event.clientY };
        draw();
      },
      options,
    );
    // Браузер решил, что палец листает страницу, — поворот первых пикселей отменяем
    stage.addEventListener(
      'pointercancel',
      (event) => {
        if (pointer?.id !== event.pointerId) return;
        camera = pointer.from;
        pointer = undefined;
        draw();
      },
      options,
    );
    stage.addEventListener(
      'lostpointercapture',
      () => {
        pointer = undefined;
      },
      options,
    );
  }

  return () => abort.abort();
}
