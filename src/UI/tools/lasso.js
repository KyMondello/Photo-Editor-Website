//lasso tool

//import canvas functions and certain tool functions
import { getCanvas, getCurrentImage } from '../components/canvas.js';
import { snapshotCanvas } from '../components/canvas.js';
import { getCanvasContext } from '../components/canvas.js';
import { cropRegion } from './crop.js';
import { trueCoordinates } from './highlighter.js';
    

//keeping track of xy coordinates
//idea is to use these for figuring out the selected area's...area
var startX = 0;
var startY = 0;
var endX = 0;
var endY = 0;

//keeps track of whether the user has clicked once or twice, used for getting coordinates
var click = 1;

//keeps track of whether to crop or draw image
var clicked = 0;

//get button element
const button = document.getElementById('tool-lasso');

//link button and function
button.addEventListener('click', () => lassoSelect(startX, startY, endX, endY));

//lasso tool
//takes two sets of x y coordinates
function lassoSelect(startX, startY, endX, endY)
{

    //preventing image from disappearing if there's no selected area
    if(startX == 0 && startY == 0 && endX == 0 && endY == 0)
    {
        //do nothing :)
    }

    //otherwise the area is valid
    else
    {

    //increment
    clicked += 1;

    //get the canvas context and current image
    const ctx = getCanvasContext();
    const canvas = getCurrentImage();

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
            ctx.drawImage(canvas, 0, 0);
            ctx.drawImage(selected, startX, startY);

            //save changes to canvas
            snapshotCanvas();

            //visual indication of the tool no longer being active
            document.documentElement.style.cursor = "pointer";
        }

    }


}

    //get the coordinates of the selected area
    getCanvas().addEventListener('click', function (event) 
    {
        //get starting coordinates
        if(event.altKey)
        {
            //run on every first click+alt
            if(click%2 != 0)
            {//visual indication of the tool being active
            document.documentElement.style.cursor = "crosshair";
    
            //set vars to current coordinates
            startX = event.clientX;
            startY = event.clientY;

            //increment click counter
            click+=1;

            }

            //run on every second click+alt
            else if(click%2 == 0)
            {
                
            //set vars to current coordinates
            endX = event.clientX;
            endY = event.clientY;
            
            //visual indication of the tool no longer being active
            document.documentElement.style.cursor = "pointer";

            //increment click counter
            click+=1;

            //if the user selects a region that is backwards (i.e. the starting coordinates are greater than the ending coordinates), reverse the coordinates so that the selected area is valid
            //otherwise you get a selected area that's a 1 pixel wide/tall line. Not very useful
            if(startX > endX)
            {
                //temp var
                var tempX = startX;

                //swap the values
                startX = endX;
                endX = tempX;

            }

            //same as above, but for y coordinates
            if(startY > endY)
            {
                var tempY = startY;

                startY = endY;
                endY = tempY;

            }

            //get coordinates
            const c = trueCoordinates(startX, startY, endX, endY);
            startX = c.x;
            startY = c.y;
            endX = c.ex;
            endY = c.ey;
            
            }

        }
            })
