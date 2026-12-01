//lasso tool

//import canvas functions
import { getCanvas, getCurrentImage } from '../components/canvas.js';
import { snapshotCanvas } from '../components/canvas.js';
import { getCanvasContext } from '../components/canvas.js';
import { cropRegion } from './crop.js';
    

//keeping track of xy coordinates
//idea is to use these for figuring out the selected area's...area
    var startX = 0;
    var startY = 0;
    var endX = 0;
    var endY = 0;

//keeps track of whether to crop or draw image
//CHANGE later, preferably to a button
    var clicked = 0;

//get button element
const button = document.getElementById('tool-lasso');

//link button and function
button.addEventListener('click', () => lassoSelect(200, 200, 2000, 1000));

//lasso tool
//takes x y coordinates
//hardcoded at the moment
function lassoSelect(startX, startY, endX, endY)
{
    //increment
    clicked += 1;

   // var canvas = getCurrentImage();
    const ctx = getCanvasContext();
    const canvas = getCurrentImage();

        //make a copy of the current image
        const copy = getCurrentImage();

        //if odd number of button clicks, crop down to selected area 
        if(clicked % 2 != 0)
        {

        //use crop tool to "select" the area
        cropRegion(startX,startY,endX-startX,endY-startY);

        //visual indication of the tool being active
        document.documentElement.style.cursor = "zoom-in";

        }

        //just here to see if button was clicked again
        //replace later with the a check for button staying pressed down until clicked again?
        else if(clicked % 2 == 0)
        {  

            //save the edits made to selected area
            var selected = snapshotCanvas();

            //resize ctx, otherwise image is cutoff
            ctx.canvas.width = canvas.width;
            ctx.canvas.height = canvas.height;

            //draw unaltered image first, then the altered part on top
            ctx.drawImage(copy, 0, 0, canvas.width, canvas.height);
            ctx.drawImage(selected, startX, startY);

            //save changes to canvas
            snapshotCanvas();

            //visual indication of the tool no longer being active
            document.documentElement.style.cursor = "pointer";
        }


}


//track mouse movement for X & Y coordinates
//use mousemove to constant spawn more rectangles
//mousedown ot click to spawn one at a time


/*
//REMINDER: move into function at some point
   document.addEventListener('click', function (event) 
{
    //get starting coordinates
    if(event.escapeKey)
    {
        //set vars to current coordinates
        startX = event.clientX;
        startY = event.clientY;

    }

    //get end coordinates
    else if(event.tabKey)
    {
        
        //set vars to current coordinates
        endX = event.clientX;
        endY = event.clientY;

        lassoSelect(startX, startY, endX, endY);
    
    }



    

}) */