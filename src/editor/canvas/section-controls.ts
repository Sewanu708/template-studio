import type { Component, Editor, Plugin } from 'grapesjs';

const EMPTY_SECTION = `<mj-section background-color="#ffffff" padding-top="20px" padding-right="0px" padding-bottom="20px" padding-left="0px">
  <mj-column padding="0px"></mj-column>
</mj-section>`;

type Direction = 'above' | 'below';
type Action = 'add' | 'duplicate';

function getBodyComponent(editor: Editor): Component | null {
  return editor.getWrapper()?.findType('mj-body')[0] ?? null;
}

function appendSection(editor: Editor, section: Component | null, direction: Direction, action: Action) {
  const parent = section?.parent() ?? getBodyComponent(editor);
  if (!parent) return null;

  const content = action === 'duplicate' && section ? section.clone() : EMPTY_SECTION;
  const at = section ? section.index() + (direction === 'below' ? 1 : 0) : parent.components().length;
  const [inserted] = parent.append(content, { at });

  if (inserted) {
    editor.select(inserted);
    inserted.view?.render?.();
  }

  return inserted;
}

export const sectionControlsPlugin: Plugin = (editor) => {
  let activeSection: Component | null = null;
  let controls: HTMLElement[] = [];
  let frame = 0;

  const removeControls = () => {
    controls.forEach((control) => control.remove());
    controls = [];
    activeSection?.getEl()?.classList.remove('builder-section-active');
  };

  const resolveSection = (component: Component | undefined): Component | null => {
    let current: Component | undefined = component;

    while (current) {
      if (current.is('mj-section')) return current;
      current = current.parent();
    }

    return null;
  };

  const makeButton = (
    section: Component,
    direction: Direction,
    action: Action,
  ) => {
    const doc = section.getEl()?.ownerDocument ?? document;
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'builder-section-action';
    button.textContent = action === 'add' ? '+' : 'D';
    button.title = action === 'add'
      ? `Add section ${direction}`
      : `Duplicate section ${direction}`;
    button.setAttribute('aria-label', button.title);

    button.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      appendSection(editor, section, direction, action);
    });

    return button;
  };

  const makeControl = (
    section: Component,
    direction: Direction,
  ) => {
    const doc = section.getEl()?.ownerDocument ?? document;
    const control = doc.createElement('div');
    control.className = `builder-section-control builder-section-control-${direction === 'above' ? 'top' : 'bottom'}`;
    control.append(
      makeButton(section, direction, 'add'),
      makeButton(section, direction, 'duplicate'),
    );
    return control;
  };

  const renderSectionControls = () => {
    const element = activeSection?.getEl();
    if (!activeSection || !element) return;
    if (controls.every((control) => control.parentElement === element) && controls.length) return;
    removeControls();

    element.classList.add('builder-section-active');
    const topControl = makeControl(activeSection, 'above');
    const bottomControl = makeControl(activeSection, 'below');
    element.append(topControl, bottomControl);
    controls = [topControl, bottomControl];
  };

  const renderBodyAddButton = () => {
    const body = getBodyComponent(editor);
    if (!body) return;

    const element = body.getEl();
    if (!element) return;

    element.toggleAttribute('data-builder-empty', body.components().length === 0);
    const existing = element.querySelector(':scope > .builder-body-add-section');
    if (existing) return;

    const doc = element.ownerDocument;
    const wrap = doc.createElement('div');
    wrap.className = 'builder-body-add-section';

    const prompt = doc.createElement('p');
    prompt.className = 'builder-empty-prompt';
    prompt.textContent = 'Drag a block here to start building your email';

    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'builder-body-add-section-button';
    button.textContent = '+ Add Section';
    button.title = 'Add a new section to the end of the email';
    button.setAttribute('aria-label', button.title);

    button.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      appendSection(editor, null, 'below', 'add');
    });

    wrap.append(prompt, button);
    element.appendChild(wrap);
  };

  const syncSelection = () => {
    const selected = editor.getSelected();
    const nextSection = resolveSection(selected);

    if (nextSection !== activeSection) {
      removeControls();
      activeSection = nextSection;
    }

    renderSectionControls();
  };

  const scheduleControls = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      syncSelection();
      renderBodyAddButton();
    });
  };

  editor.onReady(scheduleControls);
  editor.on('component:selected component:deselected component:update component:add component:remove canvas:refresh canvas:frame:load:body', scheduleControls);
  editor.on('destroy', () => {
    cancelAnimationFrame(frame);
    removeControls();
  });
};
