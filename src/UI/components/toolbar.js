import { getValues } from './adjustments.js';

//UI definitions of each tool button in the toolbar. Each button has an id corresponding to its tool name, which is used to identify the tool when clicked. The buttons are styled with CSS classes for consistent appearance and layout.
//Logic for tools lives elsewhere (in src/tools/), and the toolbar simply provides a way for users to select which tool they want to use.

const TOOL_CONTROLS = {
    contrast: [
        {key: 'contrast', label: 'Contrast', min: -128, max: 128, value: 0},
    ],
    color: [
        {key: 'brightness', label: 'Brightness', min: -100, max: 100, value: 0},
        {key: 'saturation', label: 'Saturation', min: -100, max: 100, value: 0},
    ],
    blur: [
        {key: 'blur', label: 'Blur', min: 0, max: 100, value: 0}
    ],
};

const FILTER_OPTIONS = [
    
    {key: 'Sepia', label: 'Sepia'},

    
    {key: 'Black&White', label: 'Black and White'},
    
    
    {key: 'Gray', label: 'Grey'},
    
    
    {key: 'NightVision', label: 'Night Vision'},
    
    
    {key:'Warm', label:'Warm'},
    
    {key:'Cool', label:'Cool'}
]

const CROP_OPTIONS = [
    {key: '1/1', label: 'Square (1:1)', aspect: {w: 1, h: 1}},
    {key: '9/16', label: 'Phone Screen (9:16)', aspect: {w: 9, h: 16}},
    {key: '3/4', label: 'Portrait (3:4)', aspect: {w: 3, h: 4}},
    {key: '4/3', label: 'Landscape (4:3)', aspect: {w: 4, h: 3}},
    {key: '16/9', label: 'Widescreen (16:9)', aspect: {w: 16, h: 9}},
    {key: '9/10', label: 'Trim Edges (90%)', ratio: 9/10},
    {key: '3/4', label: 'Light Crop (75%)', ratio: 3/4},
    {key: '2/3', label: 'Medium Crop (66%)', ratio: 2/3},
    {key: '1/2', label: 'Tight Crop (50%)', ratio: 1/2},
    {key: '1/3', label: 'Close-up (33%)', ratio: 1/3},
    
];

const HIGHLIGHTER_OPTIONS = [
    {key: 'blue', label: 'Blue'},
    {key: 'green', label: 'Green'},
    {key: 'yellow', label: 'Yellow'},
    {key: 'red', label: 'Red'},
    {key: 'pink', label: 'Pink'},
]


const controls = document.getElementById('tool-controls');
let activeTool = null;
let activeFilter = null; // Track the currently active filter (shared by all filter buttons)

function showToolControls(toolName) {
    activeTool = toolName;
    controls.innerHTML = ''; // Clear existing controls

    //Highlight active tool button
    document.querySelectorAll('.toolbar button').forEach(button => {
        button.classList.toggle('active', button.id === `tool-${toolName}`);
    });

    if(toolName === 'filters'){
        FILTER_OPTIONS.forEach(config => controls.appendChild(createFilterButton(toolName, config)));
        return;
    }

    if(toolName === 'crop'){
        CROP_OPTIONS.forEach(config => controls.appendChild(createCropButton(toolName, config)));
        return;
    }

    if(toolName === 'highlighter'){
        HIGHLIGHTER_OPTIONS.forEach(config => controls.appendChild(createHighlighterButton(toolName, config)));
        return;
    }

    const sliders = TOOL_CONTROLS[toolName];
    if(!sliders){
        controls.innerHTML = `<p class = "tool-placeholder">No controls available for ${toolName}</p>`;
        return;
    }

    sliders.forEach(config => { controls.appendChild(createSlider(toolName, config)); });
}

document.addEventListener('canvas:loaded', () => {
  if (activeTool) showToolControls(activeTool);   // rebuild sliders at defaults
});


function createSlider(toolName, {key, label, min, max, step=1, value, unit=''}) {
    //`value` is the default (used by double-click reset); start from the live value if there is one,
    //so reselecting a tool does not show 0 while an adjustment is still applied
    const defaultValue = value;
    const current = getValues()[key];
    if (current !== undefined) value = current;

    const wrapper = document.createElement('label');
    wrapper.className = 'slider-control';
    wrapper.innerHTML = `
        <span class = "slider-label">${label} <output>${value}${unit}</output></span>
        <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-tool="${toolName}" data-key="${key}">
    `;

    const input = wrapper.querySelector('input');
    const output = wrapper.querySelector('output');
    
    // Fires continuously while the user drags the slider, allowing for real-time updates to the image
    input.addEventListener('input', (event) => {
        output.textContent = `${input.value}${unit}`;
        emit('tool:input', toolName, key, input.value); // Emit event for real-time updates
    });

    // Fires when the user releases the slider, allowing for final adjustments or undo history
    input.addEventListener('change', () => emit('tool:change', toolName, key, input.value)); // Emit event for final value

    //Double-clicking the slider resets it to its default value
    input.addEventListener('dblclick', () => {
        input.value = defaultValue;
        input.dispatchEvent(new Event('input')); // Trigger input event to update output and image
        input.dispatchEvent(new Event('change')); // Trigger change event for undo history
    });
    return wrapper;
}


//Keep visible sliders in step with the real values (undo/redo, highlighter commit, new image)
document.addEventListener('adjustments:changed', ({detail}) => {
    controls.querySelectorAll('input[type="range"][data-key]').forEach(input => {
        const v = detail[input.dataset.key];
        if (v === undefined || Number(input.value) === v) return;
        input.value = v;
        const output = input.closest('label')?.querySelector('output');
        if (output) output.textContent = input.value;
    });
});

function createFilterButton(toolName, {key,label}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-button';
    button.textContent = label;
    button.dataset.tool = toolName;
    button.dataset.key = key;
    button.addEventListener('click', () => {
        //filters change the pixels permanently, so every click applies (undo reverts)
        activeFilter = key;
        controls.querySelectorAll('.filter-button').forEach(b =>
            b.classList.toggle('active', b.dataset.key === activeFilter));
        document.dispatchEvent(new CustomEvent('filter:apply', {
            detail: {tool: toolName, key, active: true}
        }));
    });
    return button;
}

function createCropButton(toolName, {key, label, ratio, aspect}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-button';
    button.textContent = label;
    button.dataset.tool = toolName;
    button.dataset.key = key;
    button.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('crop:apply', {
            detail: {tool: toolName, key, ratio, aspect}
        }));
    });
    return button;
}

function createHighlighterButton(toolName, {key,label}) {
    const button = document.createElement('button');
    button.type = 'button'; 
    button.className = 'filter-button';
    button.textContent = label;
    button.dataset.tool = toolName;
    button.dataset.key = key;
    button.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('highlighter:apply', {
            detail: {tool: toolName, key, active: true}
        }));
    });
    return button;
}


function emit(eventName, tool, key, value) {
    document.dispatchEvent(new CustomEvent(eventName, { detail: { tool, key, value: Number(value) } }));
}

// Wire every toolbar button: id="tool-<toolName>" to showToolControls(<toolName>) when clicked
document.querySelectorAll('#toolbar button').forEach(button => {
    button.addEventListener('click', () => showToolControls(button.id.replace('tool-', '')));
});

// TEMP: lets you test the UI before the logic exists. Remove once tools are wired up.
document.addEventListener('tool:input', e => console.log('input', e.detail));
document.addEventListener('tool:change', e => console.log('change', e.detail));