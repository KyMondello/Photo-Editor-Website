//import canvas functions
import { getCurrentImage, getCanvas, snapshotCanvas } from '../components/canvas.js';
import { getCanvasContext } from '../components/canvas.js';


//get button element
const button = document.getElementById('tool-resize');

//accidentally figured out resize while working on crop
//only accepts ratio in this format -> num1/num2
button.addEventListener('click',() =>  resize(2/1));

//resize image using a ratio
function resize(ratio)
{
    const ctx = getCanvasContext();

    //the canvas itself (its size changes with crop/rotate, unlike the original upload)
    const can = getCanvas();

    //preventing unseen by user errors
    if(!getCurrentImage())return;

    //copy what is on the canvas now, so earlier edits (crop, filters, ...) are kept
    const src = snapshotCanvas();

    //center resized image when drawn
    //canvas w/h divided by 2 - image w/h divided by 2 to calculate the center of both
    const x = (can.width/2)-(src.width*ratio)/2;
    const y = (can.height/2)-(src.height*ratio)/2;

    //clear old pic from canvas, otherwise you'll see the unaltered image
    ctx.clearRect(0, 0, can.width, can.height);

    //display resized image
    ctx.drawImage(src, 0,0, src.width ,src.height, x, y, src.width*ratio,src.height*ratio);

}