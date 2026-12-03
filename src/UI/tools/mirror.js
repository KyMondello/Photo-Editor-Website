//import canvas functions
import { getCurrentImage } from '../components/canvas.js';
import { getCanvasContext } from '../components/canvas.js';
import { snapshotCanvas } from '../components/canvas.js';


function mirrorImage()
{
    //Get the current image data from the canvas
    const canvas = getCurrentImage();
    const ctx = getCanvasContext();

    //preventing unseen by the user errors
    if(!canvas)return;

    //save to restore later
    ctx.save();

    //take a snapshot of the current canvas
    //its size is what counts: after a crop/rotate it no longer matches the original upload
    var copy = snapshotCanvas();
    const w = copy.width;
    const h = copy.height;

    //invert x coordinates
    ctx.scale(-1,1);

    //clear old pic from canvas, otherwise you'll see the unaltered image
    ctx.clearRect(0, 0, w, h);

    //display image
    ctx.drawImage(copy, 0, 0, -w, h);

    //take snapshot to save edits made to the canvas
    snapshotCanvas();

    //just in case
    ctx.restore();
    
}

document.addEventListener('keydown', function (event) 
{
    if(event.key === "m")
    {
        mirrorImage();
    }

});

