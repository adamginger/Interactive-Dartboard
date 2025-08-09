I want to create a docker app that can run on an unattended computer that does the following:
An interactive dartboard. It will have a projector aiming at a darboard and will map out the shapes around the board for each of the scores. There will be a second touchscreen for users to start a game. There should be an admin portal that I can logon remotely to to configure the system, add players once they pay etc. This game will go in a sports bar.
I will have a camera on the dartboard that detects where the dart lands.
When a user scores, it will take that value and keep a digital tally.
The projector will complete an animation. etc.

I want to be able to have the option of playing other games rather than traditional darts, such as round the world etc. The projector will help with this.

The way this should work is I boot the computer, a full screen browser will open on each screen, Screen 1 will be the projector and Screen 2 will be the touch screen controller at the board.

It should have a good looking interface that is fun and themed. When a user scores a cool animation should play. Think bowling for darts.

Authentication to the admin panel should be simple username and password initally.

I am thinking of running this with a DELL 4K Webcam on an Optiplex or Intel NUC. It'll likely be windows.

The app should be containerised so it is easily scalable.

It should have a lifetime scoreboard.

When a dart lands there should be. cool animation. this should play from where the dart lands only once it has landed. The camera vision should ignore the players collecting darts etc.

The projector will not be centered on the dartboard so to the side I can project the running score, and whilst idle i can play animations/adverts/scores/pricing etc.

There should be a settings window I can use to do the projection mapping. and test the camera etc.

Use your imagination for some more features.

Admin Features:
Projection Mapping
Camera Zoom and Zone Mapping 

Admin login button should only appear after holding the logo for 5 seconds.
it should be a 6 digit pin code.

The screens themselves should be seperate e.g. localhost:8080/board, localhost:8080/panel, darts:8080/admin (remote) etc. 